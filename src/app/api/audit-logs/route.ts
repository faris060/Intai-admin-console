import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/database';
import { verifyAuth } from '@/lib/auth-utils';

export async function GET(request: NextRequest) {
    try {
        const authUser = verifyAuth(request);
        if (!authUser) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const search = searchParams.get('search')?.toLowerCase() || '';
        const category = searchParams.get('category') || 'all';
        const severity = searchParams.get('severity') || 'all';
        const outcome = searchParams.get('outcome') || 'all';
        const date = searchParams.get('date') || 'today';
        const startDate = searchParams.get('startDate');
        const endDate = searchParams.get('endDate');
        const source = searchParams.get('source') || 'all';

        const db = getDatabase();

        let conditions = [];
        let params = [];
        let paramIndex = 1;

        // Role-based filtering: PIC sees only their own logs
        if (authUser.role === 'pic') {
            conditions.push(`al.username = $${paramIndex}`);
            params.push(authUser.username);
            paramIndex++;
        }

        // Search filter
        if (search) {
            conditions.push(`(
                CAST(al.action AS TEXT) ILIKE $${paramIndex} OR
                CAST(al.description AS TEXT) ILIKE $${paramIndex} OR
                CAST(al.username AS TEXT) ILIKE $${paramIndex} OR
                CAST(al.resource_type AS TEXT) ILIKE $${paramIndex} OR
                CAST(al.event_type AS TEXT) ILIKE $${paramIndex} OR
                CAST(al.resource AS TEXT) ILIKE $${paramIndex} OR
                CAST(al.ip_address AS TEXT) ILIKE $${paramIndex}
            )`);
            params.push(`%${search}%`);
            paramIndex++;
        }

        // Category filter
        if (category !== 'all') {
            conditions.push(`(al.category = $${paramIndex} OR al.resource_type = $${paramIndex})`);
            params.push(category);
            paramIndex++;
        }

        // Severity filter
        if (severity !== 'all') {
            conditions.push(`al.severity = $${paramIndex}`);
            params.push(severity);
            paramIndex++;
        }

        // Outcome filter
        if (outcome !== 'all') {
            conditions.push(`al.outcome = $${paramIndex}`);
            params.push(outcome);
            paramIndex++;
        }

        // Source filter
        if (source !== 'all') {
            conditions.push(`al.source = $${paramIndex}`);
            params.push(source);
            paramIndex++;
        }

        // Date filter
        if (startDate && endDate) {
            conditions.push(`DATE(al.timestamp) >= $${paramIndex} AND DATE(al.timestamp) <= $${paramIndex + 1}`);
            params.push(startDate, endDate);
            paramIndex += 2;
        } else if (date === 'today') {
            conditions.push(`DATE(al.timestamp) = CURRENT_DATE`);
        } else if (date === 'week') {
            conditions.push(`al.timestamp >= CURRENT_DATE - INTERVAL '7 days'`);
        } else if (date === 'month') {
            conditions.push(`al.timestamp >= CURRENT_DATE - INTERVAL '30 days'`);
        } else if (date === 'quarter') {
            conditions.push(`al.timestamp >= CURRENT_DATE - INTERVAL '90 days'`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const query = `
      SELECT 
        al.id,
        al.action,
        al.resource_type,
        al.ip_address,
        al.user_agent,
        al.event_type,
        al.category,
        al.severity,
        al.username,
        al.description,
        al.resource,
        al.outcome,
        al.timestamp,
        al.details,
        al.success,
        al.error_message,
        al.source,
        au.role as user_role
      FROM audit_logs al
      LEFT JOIN admin_users au ON al.username = au.username
      ${whereClause}
      ORDER BY al.timestamp DESC
      LIMIT 100
    `;

        const result = await db.query(query, params);

        // Map the database results to the frontend expected format
        const logs = result.rows.map((row: any) => {
            // Logic to determine display values if modern columns are empty
            const event = row.event_type || (row.action ? row.action.charAt(0).toUpperCase() + row.action.slice(1) : 'Unknown Event');
            const logCategory = row.category || row.resource_type || 'system';

            // Derive severity if missing
            let logSeverity = row.severity;
            if (!logSeverity) {
                if (row.action === 'delete' || row.action === 'blocked') logSeverity = 'warning';
                else if (row.error_message || row.success === false) logSeverity = 'error';
                else logSeverity = 'info';
            }

            // Derive outcome if missing
            let logOutcome = row.outcome;
            if (!logOutcome) {
                if (row.success === true) logOutcome = 'success';
                else if (row.success === false) logOutcome = 'failure';
                else logOutcome = 'probs_success'; // Default fallback
            }

            return {
                id: row.id,
                timestamp: new Date(row.timestamp).toLocaleString(), // Basic formatting, client can improve
                event: event,
                category: logCategory,
                severity: logSeverity,
                user: row.username || 'System',
                description: row.description || row.error_message || `Action: ${row.action} on ${row.resource_type}`,
                ipAddress: row.ip_address || 'N/A',
                userAgent: row.user_agent || 'N/A',
                resource: row.resource || row.resource_type || 'N/A',
                outcome: logOutcome,
                details: row.details || {},
                source: row.source || 'admin_console',
                role: row.user_role || 'Admin' // Default to Admin if not found or explicit
            };
        });

        return NextResponse.json(logs);

    } catch (error) {
        console.error('Error fetching audit logs:', error);
        return NextResponse.json(
            { error: 'Failed to fetch audit logs' },
            { status: 500 }
        );
    }
}
