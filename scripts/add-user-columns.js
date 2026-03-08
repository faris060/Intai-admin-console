const { Pool } = require('pg');

const config = {
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5432'),
    database: process.env.DATABASE_NAME || 'intai_system',
    user: process.env.DATABASE_USER || 'postgres',
    password: process.env.DATABASE_PASSWORD || 'postgres',
};

const pool = new Pool(config);

async function migrate() {
    try {
        console.log('🔄 Checking and adding missing columns to admin_users...');

        await pool.query('ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE;');
        console.log('✅ Added is_verified column.');

        await pool.query('ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS verification_token VARCHAR(255);');
        console.log('✅ Added verification_token column.');

    } catch (err) {
        console.error('❌ Error updating database:', err);
    } finally {
        await pool.end();
    }
}

migrate();
