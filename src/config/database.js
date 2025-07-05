const mysql = require('mysql2/promise');

const dbConfig = {
  host: '192.168.1.64',
  user: 'root',
  password: 'Weekend#8',
  database: 'autidb',
  port: 3306
};

// Create a connection pool
const pool = mysql.createPool(dbConfig);

// Export the pool for use in other files
module.exports = pool; 