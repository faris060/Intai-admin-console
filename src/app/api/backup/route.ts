import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import path from 'path';
import fs from 'fs';
import { promisify } from 'util';
import { logAudit } from '@/lib/audit';
import { verifyAuth } from '@/lib/auth-utils';

const execAsync = promisify(exec);
const BACKUP_DIR = path.join(process.cwd(), 'backups');

// Ensure backup directory exists
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR);
}

// GET: List backups
export async function GET() {
  try {
    const files = fs.readdirSync(BACKUP_DIR)
      .filter(file => file.endsWith('.sql'))
      .map(file => {
        const stats = fs.statSync(path.join(BACKUP_DIR, file));
        return {
          id: file,
          filename: file,
          size: (stats.size / 1024 / 1024).toFixed(2) + ' MB',
          date: stats.mtime.toISOString(),
          status: 'completed'
        };
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return NextResponse.json({ success: true, backups: files });
  } catch (error) {
    console.error('Error listing backups:', error);
    return NextResponse.json({ error: 'Failed to list backups' }, { status: 500 });
  }
}

// POST: Create backup
export async function POST(request: NextRequest) {
  try {
    const authUser = verifyAuth(request);
    const userId = authUser?.userId || 'system';
    const username = authUser?.username || 'System';

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `backup-${timestamp}.sql`;
    const filepath = path.join(BACKUP_DIR, filename);

    // Note: pg_dump needs PGPASSWORD env var passed specifically if not using .pgpass
    // We'll use the connection string approach or env vars if available.
    // Assuming standard environment variables for now:
    // POSTGRES_USER, POSTGRES_HOST, POSTGRES_DB

    // Get DB config from env vars
    // We map generic env vars to what pg_dump expects or use a connection string
    const user = process.env.DATABASE_USER || 'intai_admin';
    const host = process.env.DATABASE_HOST || 'localhost';
    const dbName = process.env.DATABASE_NAME || 'intai_system';
    const port = process.env.DATABASE_PORT || '5432';
    const password = process.env.DATABASE_PASSWORD;

    // Use connection string for reliability (handles password securely without env var propagation issues on some systems)
    // Format: postgresql://user:password@host:port/dbname
    // Note: If password has special chars it needs encoding, but for now we trust simple password or environment setup
    // Safer to set PGPASSWORD env var which pg_dump respects.

    // Command: pg_dump -U [user] -h [host] -p [port] [dbname] > [file]
    const command = `pg_dump -U ${user} -h ${host} -p ${port} ${dbName} > "${filepath}"`;

    await execAsync(command, {
      env: {
        ...process.env,
        PGPASSWORD: password // Directly pass the password to the child process env
      }
    });

    logAudit({
      action: 'create_backup',
      resourceType: 'system',
      description: `Created database backup: ${filename}`,
      category: 'settings',
      severity: 'info',
      req: request,
      userId,
      username
    });

    return NextResponse.json({
      success: true,
      message: 'Backup created successfully',
      backup: {
        id: filename,
        filename: filename,
        date: new Date().toISOString(),
        status: 'completed'
      }
    });

  } catch (error: any) {
    console.error('Backup failed:', error);
    return NextResponse.json({ error: 'Backup failed: ' + error.message }, { status: 500 });
  }
}

// DELETE: Delete backup
export async function DELETE(request: NextRequest) {
  try {
    const authUser = verifyAuth(request);
    const userId = authUser?.userId || 'system';
    const username = authUser?.username || 'System';

    const { searchParams } = new URL(request.url);
    const filename = searchParams.get('filename');

    if (!filename) {
      return NextResponse.json({ error: 'Filename required' }, { status: 400 });
    }

    const filepath = path.join(BACKUP_DIR, filename);
    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath);

      logAudit({
        action: 'delete_backup',
        resourceType: 'system',
        description: `Deleted database backup: ${filename}`,
        category: 'settings',
        severity: 'warning',
        req: request,
        userId,
        username
      });

      return NextResponse.json({ success: true, message: 'Backup deleted' });
    } else {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }
  } catch (error: any) {
    console.error('Delete failed:', error);
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 });
  }
}