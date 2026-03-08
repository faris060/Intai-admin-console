const { Client } = require('pg');
const fs = require('fs');

const client = new Client({
    user: 'postgres',
    host: 'localhost',
    database: 'intai_system',
    password: 'postgres',
    port: 5432,
});

async function checkPhotos() {
    await client.connect();
    try {
        const res = await client.query(`
      SELECT 
        p.id, 
        p.full_name, 
        (SELECT web_path FROM face_images fi WHERE fi.person_id = p.id AND fi.is_primary = true LIMIT 1) as primary_photo,
        (SELECT web_path FROM face_images fi WHERE fi.person_id = p.id ORDER BY created_at DESC LIMIT 1) as latest_photo,
        (SELECT detected_web_path FROM recognition_logs rl WHERE rl.person_id = p.id ORDER BY detection_timestamp DESC LIMIT 1) as log_photo
      FROM persons p 
      WHERE p.status = 'enrolled'
    `);

        const output = {
            users: res.rows,
            sample_face_image: (await client.query('SELECT * FROM face_images LIMIT 1')).rows[0]
        };

        fs.writeFileSync('user-photos.json', JSON.stringify(output, null, 2));
        console.log('Written to user-photos.json');

    } catch (err) { // ... existing error handling ...
        console.error(err);
    } finally {
        await client.end();
    }
}

checkPhotos();
