import 'dotenv/config';
import mysql from 'mysql2/promise';

// un pool reutiliza conexiones a MySQL en lugar de abrir una nueva en cada consulta
export default mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true, // los DECIMAL (presupuesto) llegan como número y no como texto
});
