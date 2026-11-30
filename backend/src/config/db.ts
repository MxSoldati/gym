import mysql, { Pool } from 'mysql2/promise';

const dbHost = process.env.DB_HOST || '127.0.0.1';
const isLocalHost = dbHost === '127.0.0.1' || dbHost === 'localhost';

const pool: Pool = mysql.createPool({
  host: dbHost,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'gymmax',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
  allowPublicKeyRetrieval: isLocalHost || process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
});

export async function checkDatabaseConnection(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.query('SELECT 1');
  } finally {
    connection.release();
  }
}

export default pool;
