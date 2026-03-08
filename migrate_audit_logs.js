
const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'intai_system',
});

async function migrate() {
    try {
        const client = await pool.connect();
        console.log('Connected to database...');

        console.log('Adding source column to audit_logs...');
        await client.query(`
      ALTER TABLE audit_logs 
      ADD COLUMN IF NOT EXISTS source VARCHAR(50) DEFAULT 'admin_console';
    `);

        console.log('Migration completed successfully.');
        client.release();
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

migrate();
