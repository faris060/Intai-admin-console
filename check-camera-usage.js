
const { Client } = require('pg');
const fs = require('fs');

const client = new Client({
    user: 'postgres',
    host: 'localhost',
    database: 'intai_system',
    password: 'postgres',
    port: 5432,
});

async function run() {
    try {
        await client.connect();
        let output = '';

        // Check logs count for each camera
        output += '--- CAMERA USAGE ---\n';
        const usage = await client.query(`
      SELECT c.id, c.name, COUNT(rl.id) as log_count 
      FROM cameras c 
      LEFT JOIN recognition_logs rl ON c.id = rl.camera_id 
      GROUP BY c.id, c.name
      ORDER BY log_count DESC
    `);

        usage.rows.forEach(cam => {
            output += `ID: ${cam.id}, Name: "${cam.name}", Logs: ${cam.log_count}\n`;
        });

        fs.writeFileSync('camera-usage.txt', output);
        console.log('Done writing camera-usage.txt');

    } catch (err) {
        console.error('Database error:', err);
    } finally {
        await client.end();
    }
}

run();
