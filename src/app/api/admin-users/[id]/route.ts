import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/database';
import { logAudit } from '@/lib/audit';
import jwt from 'jsonwebtoken';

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

export async function DELETE(
    request: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    try {
        const params = await props.params;
        const id = params.id;

        // TODO: Get current user ID from session to prevent self-deletion
        // const session = await getServerSession(authOptions);
        // if (session.user.id === id) ...

        const db = getDatabase();

        // Check if user exists first
        const checkUser = await db.query('SELECT username, role, full_name FROM admin_users WHERE id = $1', [id]);

        if (checkUser.rows.length === 0) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const targetUser = checkUser.rows[0];

        // Prevent deleting the main 'admin' user if hardcoded/protected
        if (targetUser.username === 'admin') {
            return NextResponse.json({ error: 'Cannot delete the main system administrator' }, { status: 403 });
        }

        // Prevent deleting the only remaining admin
        if (targetUser.role === 'admin') {
            const adminCountResult = await db.query("SELECT COUNT(*) FROM admin_users WHERE role = 'admin'");
            if (parseInt(adminCountResult.rows[0].count, 10) <= 1) {
                return NextResponse.json({ error: 'Cannot delete the only remaining administrator.' }, { status: 400 });
            }
        }

        // Delete user
        await db.query('DELETE FROM admin_users WHERE id = $1', [id]);

        // Log audit
        await logAudit({
            action: 'delete',
            resourceType: 'system_user',
            resourceId: id,
            username: 'admin', // Replace with actual session user
            req: request,
            details: { deletedUser: targetUser.username },
            description: `Deleted system user ${targetUser.username} (${targetUser.role})`,
            category: 'user_management',
            severity: 'warning'
        });

        return NextResponse.json({ success: true, message: 'User deleted successfully' });

    } catch (error) {
        console.error('Error deleting user:', error);
        return NextResponse.json(
            { error: 'Failed to delete user' },
            { status: 500 }
        );
    }
}

export async function PATCH(
    request: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    try {
        const params = await props.params;
        const id = params.id;
        const body = await request.json();
        const { is_active } = body;

        const db = getDatabase();

        // Check if user exists
        const checkUser = await db.query('SELECT username, role FROM admin_users WHERE id = $1', [id]);
        if (checkUser.rows.length === 0) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }
        const targetUser = checkUser.rows[0];

        // Prevent disabling main admin
        if (targetUser.username === 'admin' && is_active === false) {
            return NextResponse.json({ error: 'Cannot disable the main system administrator' }, { status: 403 });
        }

        // Prevent disabling the only remaining admin
        if (targetUser.role === 'admin' && is_active === false) {
            const adminCountResult = await db.query("SELECT COUNT(*) FROM admin_users WHERE role = 'admin' AND is_active = true");
            if (parseInt(adminCountResult.rows[0].count, 10) <= 1) {
                return NextResponse.json({ error: 'Cannot disable the only remaining active administrator.' }, { status: 400 });
            }
        }

        const result = await db.query(
            'UPDATE admin_users SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING id, username, is_active',
            [is_active, id]
        );

        // Log audit
        await logAudit({
            action: 'update',
            resourceType: 'system_user',
            resourceId: id,
            username: 'admin', // Replace with actual session user
            req: request,
            details: { is_active },
            description: `${is_active ? 'Enabled' : 'Disabled'} system user ${targetUser.username}`,
            category: 'user_management',
            severity: 'info'
        });

        return NextResponse.json({ success: true, user: result.rows[0] });

    } catch (error) {
        console.error('Error updating user status:', error);
        return NextResponse.json(
            { error: 'Failed to update user status' },
            { status: 500 }
        );
    }
}

export async function PUT(
    request: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    try {
        const params = await props.params;
        const id = params.id;
        const body = await request.json();
        const { username, email, full_name, role } = body;

        const db = getDatabase();

        // Check if user exists
        const checkUser = await db.query('SELECT username, role FROM admin_users WHERE id = $1', [id]);
        if (checkUser.rows.length === 0) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        // Prevent modifying the main 'admin' role
        const targetUser = checkUser.rows[0];
        if (targetUser.username === 'admin' && role !== 'admin') {
            return NextResponse.json({ error: 'Cannot change the role of the main system administrator' }, { status: 403 });
        }

        // Prevent demoting the only remaining admin
        if (targetUser.role === 'admin' && role === 'pic') {
            const adminCountResult = await db.query("SELECT COUNT(*) FROM admin_users WHERE role = 'admin'");
            if (parseInt(adminCountResult.rows[0].count, 10) <= 1) {
                return NextResponse.json({ error: 'Cannot demote the only remaining administrator. Please assign a new administrator first.' }, { status: 400 });
            }
        }

        // Check if username already exists for another user
        if (username) {
            const checkUsername = await db.query('SELECT id FROM admin_users WHERE username = $1 AND id != $2', [username, id]);
            if (checkUsername.rows.length > 0) {
                return NextResponse.json({ error: 'Username already taken' }, { status: 400 });
            }
        }

        // Check if email already exists
        if (email) {
            const checkEmail = await db.query('SELECT id FROM admin_users WHERE email = $1 AND id != $2', [email, id]);
            if (checkEmail.rows.length > 0) {
                return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
            }
        }

        // Implement Role Swap Logic
        let requiresLogout = false;
        if (role === 'admin' && targetUser.role !== 'admin') {
            const currentUser = await getUserFromToken(request);
            const currentUserId = currentUser?.userId;

            // Demote all other admins to 'pic' to ensure only one admin exists
            await db.query(`UPDATE admin_users SET role = 'pic' WHERE role = 'admin' AND id != $1`, [id]);

            // If the current user was an admin, they are now demoted and should be logged out
            if (currentUserId && currentUserId !== id) {
                requiresLogout = true;
            }
        }

        const result = await db.query(
            'UPDATE admin_users SET username = COALESCE($1, username), email = COALESCE($2, email), full_name = COALESCE($3, full_name), role = COALESCE($4, role), updated_at = NOW() WHERE id = $5 RETURNING id, username, email, full_name, role',
            [username, email, full_name, role, id]
        );

        // Log audit
        await logAudit({
            action: 'update',
            resourceType: 'system_user',
            resourceId: id,
            username: 'admin', // Replace with actual session user
            req: request,
            details: { username, email, full_name, role },
            description: `Updated details for system user ${result.rows[0].username}`,
            category: 'user_management',
            severity: 'info'
        });

        return NextResponse.json({ success: true, user: result.rows[0], requiresLogout });

    } catch (error) {
        console.error('Error updating user:', error);
        return NextResponse.json(
            { error: 'Failed to update user' },
            { status: 500 }
        );
    }
}
