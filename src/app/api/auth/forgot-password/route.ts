import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/database';
import { sendPasswordResetEmail } from '@/lib/email';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
    try {
        const { email } = await request.json();

        if (!email) {
            return NextResponse.json({ success: false, error: 'Email is required' }, { status: 400 });
        }

        // Check if user exists
        const users = await query('SELECT id FROM admin_users WHERE email = $1 AND is_active = true', [email]);
        if (users.length === 0) {
            // SECURITY: Don't reveal if user exists. Fake a success response.
            // Deliberately delay response slightly to mitigate timing attacks if desired, 
            // but for this scope we'll just return successfully.
            return NextResponse.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
        }

        // Generate secure token
        const token = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

        // Expiration: 1 hour from now
        const expiresAt = new Date(Date.now() + 3600000);

        // Save to DB
        await query(
            'INSERT INTO password_resets (email, token_hash, expires_at) VALUES ($1, $2, $3)',
            [email, tokenHash, expiresAt]
        );

        // Send Email
        const emailSent = await sendPasswordResetEmail(email, token);

        if (!emailSent) {
            return NextResponse.json({ success: false, error: 'Failed to send email. Check server logs.' }, { status: 500 });
        }

        return NextResponse.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
    } catch (error) {
        console.error('Forgot Password Error:', error);
        return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
    }
}
