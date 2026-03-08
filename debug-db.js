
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

        output += '--- CAMERAS ---\n';
        const cameras = await client.query('SELECT id, name FROM cameras');
        cameras.rows.forEach(cam => output += `ID: ${cam.id}, Name: ${cam.name}\n`);

        output += '\n--- RECENT LOGS (Top 5) ---\n';
        const logs = await client.query('SELECT r.camera_id, c.name, r.detection_timestamp FROM recognition_logs r LEFT JOIN cameras c ON r.camera_id = c.id ORDER BY detection_timestamp DESC LIMIT 5');
        logs.rows.forEach(log => output += `CamID: ${log.camera_id}, CamName: ${log.name}, Time: ${log.detection_timestamp}\n`);

        fs.writeFileSync('debug-result.txt', output);
        console.log('Done writing debug-result.txt');

    } catch (err) {
        console.error('Database error:', err);
    } finally {
        await client.end();
    }
}

run();
