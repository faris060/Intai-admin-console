
const { Pool } = require('pg');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

// Load env from .env file if it exists
const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
}

const pool = new Pool({
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5432'),
    database: process.env.DATABASE_NAME || 'intai_system',
    user: process.env.DATABASE_USER || 'intai_admin',
    password: process.env.DATABASE_PASSWORD,
});

async function main() {
    const settings = [
        {
            key: 'auth.timeout.enabled',
            value: 'false',
            value_type: 'boolean',
            description: 'Enable session timeout for security',
            category: 'security',
            is_system_setting: true
        },
        {
            key: 'auth.inactivity.enabled',
            value: 'false',
            value_type: 'boolean',
            description: 'Enable inactivity logout',
            category: 'security',
            is_system_setting: true
        }
    ];

    try {
        const client = await pool.connect();
        console.log('Connected to database');

        for (const setting of settings) {
            try {
                // Upsert
                const res = await client.query(`
          INSERT INTO system_settings (key, value, value_type, description, category, is_system_setting)
          VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT (key) DO NOTHING;
        `, [setting.key, setting.value, setting.value_type, setting.description, setting.category, setting.is_system_setting]);
                console.log(`Inserted/Ensured ${setting.key}`);
            } catch (e) {
                console.error(`Error inserting ${setting.key}:`, e);
            }
        }
        client.release();
    } catch (err) {
        console.error('Database connection error', err);
    } finally {
        await pool.end();
    }
}

main();
