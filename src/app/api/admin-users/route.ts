import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/database';

// Note: we're assuming internal API security
// Real auth check should happen via middleware or session check.

export async function GET() {
    try {
        const db = getDatabase();

        const result = await db.query(
            `SELECT 
                id, 
                username, 
                email, 
                full_name, 
                role, 
                is_active, 
                created_at,
                last_login_at
            FROM admin_users 
            ORDER BY created_at DESC`
        );

        return NextResponse.json(result.rows);
    } catch (error) {
        console.error('Error fetching admin users:', error);
        return NextResponse.json(
            { error: 'Failed to fetch users' },
            { status: 500 }
        );
    }
}
