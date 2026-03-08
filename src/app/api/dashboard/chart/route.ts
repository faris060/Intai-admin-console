import { NextResponse } from 'next/server'
import { getDatabase } from '@/lib/database'

export async function GET() {
  try {
    const db = getDatabase()

    // Get daily stats for the last 7 days
    const chartQuery = `
      WITH date_series AS (
        SELECT generate_series(
          CURRENT_DATE - INTERVAL '6 days',
          CURRENT_DATE,
          '1 day'::interval
        )::date AS day
      ),
      daily_valid AS (
        SELECT 
          DATE(detection_timestamp) AS day,
          COUNT(*) AS count
        FROM recognition_logs
        WHERE is_match = true
          AND detection_timestamp >= CURRENT_DATE - INTERVAL '6 days'
        GROUP BY DATE(detection_timestamp)
      ),
      daily_flagged AS (
        SELECT 
          DATE(detection_timestamp) AS day,
          COUNT(*) AS count
        FROM unknown_faces
        WHERE status IN ('flagged', 'pending')
          AND detection_timestamp >= CURRENT_DATE - INTERVAL '6 days'
        GROUP BY DATE(detection_timestamp)
      )
      SELECT 
        ds.day,
        TO_CHAR(ds.day, 'Dy') as day_name,
        (SELECT COUNT(*) 
         FROM persons 
         WHERE status IN ('enrolled', 'valid') 
         AND enrolled_at IS NOT NULL
         AND DATE(enrolled_at) <= ds.day) as enrolled_users,
        COALESCE(dv.count, 0) as valid_visitors,
        COALESCE(df.count, 0) as flagged_visitors
      FROM date_series ds
      LEFT JOIN daily_valid dv ON ds.day = dv.day
      LEFT JOIN daily_flagged df ON ds.day = df.day
      ORDER BY ds.day
    `

    const result = await db.query(chartQuery)

    const chartData = result.rows.map((row: any) => ({
      day: row.day_name,
      enrolledUsers: parseInt(row.enrolled_users) || 0,
      validVisitors: parseInt(row.valid_visitors) || 0,
      flaggedVisitors: parseInt(row.flagged_visitors) || 0,
    }))

    return NextResponse.json({
      success: true,
      data: chartData,
    })
  } catch (error) {
    console.error('Error fetching chart data:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch chart data' },
      { status: 500 }
    )
  }
}
