import 'dotenv/config';
import { query } from '../src/lib/database';

async function migrate() {
  console.log('Creating password_resets table...');
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS password_resets (
        id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        token_hash VARCHAR(255) NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create index on token_hash for faster lookups
    await query(`
      CREATE INDEX IF NOT EXISTS idx_password_resets_token_hash ON password_resets(token_hash);
    `);

    // Create index on email for cleanup or rate limiting
    await query(`
      CREATE INDEX IF NOT EXISTS idx_password_resets_email ON password_resets(email);
    `);

    console.log('✅ password_resets table created successfully.');
  } catch (error) {
    console.error('❌ Error creating table:', error);
  }
}

migrate();
