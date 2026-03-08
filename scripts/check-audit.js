const { Pool } = require('pg');

const config = {
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5432'),
    database: process.env.DATABASE_NAME || 'intai_system',
    user: process.env.DATABASE_USER || 'postgres',
    password: process.env.DATABASE_PASSWORD || 'postgres',
};

const pool = new Pool(config);

async function checkLogs() {
    try {
        console.log('🔍 Checking Audit Logs...');
        console.log('--------------------------------------------------');
        const res = await pool.query('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 10');

        if (res.rows.length === 0) {
            console.log('⚠️ No audit logs found.');
        } else {
            console.log(`✅ Found ${res.rows.length} recent logs:\n`);
            res.rows.forEach(row => {
                const ts = new Date(row.timestamp).toLocaleString();
                console.log(`[${ts}]`);
                console.log(`  🔹 Action: ${row.action}`);
                console.log(`  🔹 Severity: ${row.severity}`);
                console.log(`  🔹 Description: ${row.description}`);
                console.log(`  🔹 User: ${row.username} (${row.user_id})`);
                if (row.details) {
                    console.log(`  🔹 Details: ${JSON.stringify(row.details).substring(0, 100)}...`);
                }
                console.log('--------------------------------------------------');
            });
        }
    } catch (err) {
        console.error('❌ Error querying database:', err);
    } finally {
        await pool.end();
    }
}

checkLogs();
