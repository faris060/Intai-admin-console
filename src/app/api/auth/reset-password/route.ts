import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/database';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { validatePasswordStrength } from '@/lib/auth-utils';

export async function POST(request: NextRequest) {
    try {
        const { token, password } = await request.json();

        if (!token || !password) {
            return NextResponse.json({ success: false, error: 'Token and new password are required' }, { status: 400 });
        }

        // Fetch password policy settings
        const settingsResult = await query(
            "SELECT key, value FROM system_settings WHERE key LIKE 'auth.password.%'"
        );
        const settings = settingsResult.reduce((acc: any, row: any) => {
            acc[row.key] = { value: row.value };
            return acc;
        }, {});

        // Validate password strength
        const validation = validatePasswordStrength(password, settings);
        if (!validation.valid) {
            return NextResponse.json({ success: false, error: validation.message }, { status: 400 });
        }

        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

        // Find valid token
        const resets = await query(
            'SELECT id, email FROM password_resets WHERE token_hash = $1 AND expires_at > NOW()',
            [tokenHash]
        );

        if (resets.length === 0) {
            return NextResponse.json({ success: false, error: 'Invalid or expired token' }, { status: 400 });
        }

        const { email } = resets[0];

        // Hash new password
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Update User Password
        await query(
            'UPDATE admin_users SET password_hash = $1, updated_at = NOW(), must_change_password = false WHERE email = $2',
            [passwordHash, email]
        );

        // Delete used token (and any other tokens for this email to be clean)
        await query('DELETE FROM password_resets WHERE email = $1', [email]);

        // Log the event
        // Find user ID for logging
        const userResult = await query('SELECT id FROM admin_users WHERE email = $1', [email]);
        if (userResult.length > 0) {
            const userId = userResult[0].id;
            // Simple audit log insert
            await query(
                `INSERT INTO audit_logs (user_id, action, resource_type, success, details, description, event_type, category, severity, username)
             VALUES ($1, 'update', 'user', true, $2, 'Password reset via email', 'PASSWORD_RESET', 'SECURITY', 'info', $3)`,
                [userId, JSON.stringify({ method: 'email_reset' }), email]
            );
        }

        return NextResponse.json({ success: true, message: 'Password has been reset successfully.' });

    } catch (error) {
        console.error('Reset Password Error:', error);
        return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
    }
}
