import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/database';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { logAudit } from '@/lib/audit';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

async function getUserFromToken(request: NextRequest) {
    const token = request.cookies.get('token')?.value;
    if (!token) return null;

    try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        return decoded;
    } catch (error) {
        return null;
    }
}

export async function GET(request: NextRequest) {
    try {
        const decoded = await getUserFromToken(request);
        if (!decoded || !decoded.userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const db = getDatabase();
        const result = await db.query(
            'SELECT id, username, email, full_name, role FROM admin_users WHERE id = $1',
            [decoded.userId]
        );

        if (result.rows.length === 0) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const user = result.rows[0];
        return NextResponse.json({
            user: {
                ...user,
                name: user.full_name || user.username // Fallback if full_name is null
            }
        });

    } catch (error) {
        console.error('Error fetching user profile:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function PUT(request: NextRequest) {
    try {
        const decoded = await getUserFromToken(request);
        if (!decoded || !decoded.userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { name, email, password } = body;

        const db = getDatabase();
        const updates: string[] = [];
        const values: any[] = [];
        let paramIndex = 1;

        // Retrieve current user first to log changes basically, or for audit
        const currentUserResult = await db.query('SELECT * FROM admin_users WHERE id = $1', [decoded.userId]);
        const currentUser = currentUserResult.rows[0];

        if (name) {
            updates.push(`full_name = $${paramIndex++}`);
            values.push(name);
        }
        if (email) {
            updates.push(`email = $${paramIndex++}`);
            values.push(email);
        }
        if (password) {
            // Require current password for security
            const { currentPassword } = body;
            if (!currentPassword) {
                return NextResponse.json({
                    error: 'Current password is required to set a new password'
                }, { status: 400 });
            }

            // Verify current password
            const isPasswordValid = await bcrypt.compare(currentPassword, currentUser.password_hash);
            if (!isPasswordValid) {
                return NextResponse.json({
                    error: 'Incorrect current password'
                }, { status: 401 });
            }

            // Fetch password policy settings
            const settingsResult = await db.query(
                "SELECT key, value FROM system_settings WHERE key LIKE 'auth.password.%'"
            );
            const settings = settingsResult.rows.reduce((acc: any, row: any) => {
                acc[row.key] = { value: row.value };
                return acc;
            }, {});

            const { validatePasswordStrength } = await import('@/lib/auth-utils');
            const validation = validatePasswordStrength(password, settings);
            if (!validation.valid) {
                return NextResponse.json({ error: validation.message }, { status: 400 });
            }

            const hashedPassword = await bcrypt.hash(password, 10);
            updates.push(`password_hash = $${paramIndex++}`);
            values.push(hashedPassword);

            // Add specific audit note
            await logAudit({
                action: 'password_change',
                resourceType: 'user',
                resourceId: decoded.userId,
                username: currentUser.username,
                req: request,
                description: 'User changed their password',
                category: 'security',
                severity: 'info', // High sensitivity
                success: true
            });
        }

        if (updates.length > 0) {
            values.push(decoded.userId);
            const query = `UPDATE admin_users SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING id, username, email, full_name, role`;

            const result = await db.query(query, values);
            const updatedUser = result.rows[0];

            // Re-issue token if critical info changed? 
            // Usually good practice if permission/role changes, but here it's just profile.
            // We might want to set the cookie again if we want to update the "user-username" cookie?
            // The frontend AuthProvider sets cookies on login.
            // For now, just return the data.

            // Log Audit
            await logAudit({
                action: 'update_profile',
                resourceType: 'user',
                resourceId: decoded.userId,
                username: currentUser.username,
                req: request,
                description: 'User updated their profile',
                category: 'settings',
                success: true
            });

            return NextResponse.json({
                success: true,
                user: {
                    ...updatedUser,
                    name: updatedUser.full_name
                }
            });
        }

        return NextResponse.json({ success: true, message: 'No changes made' });

    } catch (error) {
        console.error('Error updating user profile:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
