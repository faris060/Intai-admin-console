
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        const { getDatabase } = await import('@/lib/database')
        const db = getDatabase()

        const result = await db.query('SELECT id, name, location FROM cameras ORDER BY name ASC')

        // Map camera names and filter out placeholders
        const cameras = result.rows
            .filter((cam: any) => {
                // Filter out the placeholder/unused cameras
                return !['Camera 1 - Main Entrance', 'Camera 2 - Lab Area'].includes(cam.name);
            })
            .map((cam: any) => {
                // Map internal IDs to friendly names
                if (cam.name === 'cam1') return { ...cam, name: 'Camera 1' };
                if (cam.name === 'cam2') return { ...cam, name: 'Camera 2' };
                return cam;
            });

        return NextResponse.json({
            success: true,
            data: cameras
        })
    } catch (error) {
        console.error('Error fetching cameras:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch cameras' },
            { status: 500 }
        )
    }
}
