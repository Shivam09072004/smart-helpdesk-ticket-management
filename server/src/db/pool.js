import mysql from 'mysql2/promise';
import 'dotenv/config';

export const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost', port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'helpdesk', password: process.env.MYSQL_PASSWORD || 'helpdesk_password',
  database: process.env.MYSQL_DATABASE || 'helpdesk', waitForConnections: true, connectionLimit: 10
});
