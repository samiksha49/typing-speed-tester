import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();
const { Pool } = pg;
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('sslmode=require') ? { rejectUnauthorized: false } : false
});
pool.on('error', (err) => console.error('Unexpected PostgreSQL error:', err.message));
export const query = (text, params) => pool.query(text, params);
