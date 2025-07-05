const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Weekend#8',
  database: process.env.DB_NAME || 'autidb',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Debug log to check environment variable values
console.log('DB CONFIG:', dbConfig);

// Create a connection pool
const pool = mysql.createPool(dbConfig);

// Test the connection
const testConnection = async () => {
  try {
    const connection = await pool.getConnection();
    console.log('Connected to MySQL database successfully');
    connection.release();
  } catch (error) {
    console.error('Error connecting to MySQL database:', error);
    // Exit the process if we can't connect to the database
    process.exit(1);
  }
};

// Test the connection immediately
testConnection();

module.exports = pool; 