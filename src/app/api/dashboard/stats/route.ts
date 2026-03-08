import { NextResponse } from 'next/server'
import { getDatabase } from '@/lib/database'

export async function GET() {
  try {
    const db = getDatabase()

    const statsQuery = `
      WITH stats AS (
        -- Total enrolled persons (valid or enrolled)
        SELECT 
          (SELECT COUNT(*) FROM persons WHERE status IN ('enrolled', 'valid')) as total_enrolled,
          
          -- Valid visitors today (sessions > 5 mins apart)
          (
            SELECT COUNT(*) FROM (
                SELECT 
                    person_id, 
                    camera_id, 
                    detection_timestamp,
                    LAG(detection_timestamp) OVER (PARTITION BY person_id, camera_id ORDER BY detection_timestamp) as prev_ts
                FROM recognition_logs
                WHERE is_match = true 
                AND DATE(detection_timestamp) = CURRENT_DATE
            ) sub
            WHERE prev_ts IS NULL 
               OR detection_timestamp > prev_ts + INTERVAL '5 minutes'
          ) as valid_today,
          
          -- Flagged/Unknown today
          (SELECT COUNT(*) FROM unknown_faces 
           WHERE status IN ('flagged', 'pending') 
           AND DATE(last_seen_at) = CURRENT_DATE) as flagged_today
      )
      SELECT * FROM stats
    `

    const result = await db.query(statsQuery)
    const row = result.rows[0]

    return NextResponse.json({
      success: true,
      totalEnrolled: parseInt(row.total_enrolled) || 0,
      validToday: parseInt(row.valid_today) || 0,
      flaggedToday: parseInt(row.flagged_today) || 0
    })

  } catch (error) {
    console.error('Error fetching dashboard stats:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch dashboard stats' },
      { status: 500 }
    )
  }
}
