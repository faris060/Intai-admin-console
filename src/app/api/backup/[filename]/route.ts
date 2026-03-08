import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';

export async function GET(
    request: NextRequest,
    props: { params: Promise<{ filename: string }> }
) {
    const params = await props.params;
    const filename = params.filename;

    if (!filename) {
        return NextResponse.json({ error: 'Filename required' }, { status: 400 });
    }

    // Security check: prevent directory traversal
    const safeFilename = path.basename(filename);
    const BACKUP_DIR = path.join(process.cwd(), 'backups');
    const filepath = path.join(BACKUP_DIR, safeFilename);

    if (!fs.existsSync(filepath)) {
        return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    const fileBuffer = fs.readFileSync(filepath);

    return new NextResponse(fileBuffer, {
        headers: {
            'Content-Disposition': `attachment; filename="${safeFilename}"`,
            'Content-Type': 'application/sql',
        },
    });
}
