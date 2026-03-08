import { NextRequest, NextResponse } from 'next/server';
import { logAudit } from '@/lib/audit';
import { verifyAuth } from '@/lib/auth-utils';

export async function POST(request: NextRequest) {
    try {
        const authUser = verifyAuth(request);
        const userId = authUser?.userId || 'unknown';
        const username = authUser?.username || 'Unknown User';

        const body = await request.json();
        const { action, resourceType, description, category, severity, details } = body;

        await logAudit({
            action: action || 'export',
            resourceType: resourceType || 'data',
            description: description || 'User exported data',
            category: category || 'system',
            severity: severity || 'info',
            username,
            userId,
            req: request,
            details
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error recording audit log:', error);
        return NextResponse.json(
            { error: 'Failed to record audit log' },
            { status: 500 }
        );
    }
}
