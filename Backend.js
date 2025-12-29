const express = require('express');
const mysql = require('mysql2/promise'); 
require('dotenv').config();
const cors = require('cors');

const app = express();
app.use(express.json()); 
app.use(cors());

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password:process.env.DB_PASSWORD,
  database:process.env.DB_NAME,
  port: process.env.DB_PORT,
});


app.get('/insert', (req, res) => {
  res.send('Use POST to insert data.');
});


app.get('/entries', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM sheet_entries');
    res.json(rows);
  } catch (err) {
    console.error('Error fetching entries:', err);
    res.status(500).json({ error: err.message });
  }
});


app.post('/insert', async (req, res) => {
  console.log('Received payload:', req.body);
  try {
    const { columns, rows } = req.body;
    if (!Array.isArray(columns) || !Array.isArray(rows)) {
      return res.status(400).json({ error: 'Invalid payload' });
    }

    const conn = await pool.getConnection();
    try {
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS sheet_entries (
          id INT AUTO_INCREMENT PRIMARY KEY
        )
      `);

      const sanitizedColumns = columns.map(c =>
        c.replace(/[^a-zA-Z0-9_]/g, '_')
      );

      const [cols] = await conn.query(
        "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='sheet_entries'"
      );
      const existingCols = cols.map(c => c.COLUMN_NAME);

      for (const col of sanitizedColumns) {
        if (!existingCols.includes(col)) {
          await conn.execute(
            `ALTER TABLE sheet_entries ADD COLUMN \`${col}\` VARCHAR(255)`
          );
        }
      }

      const values = rows.map(row =>
        sanitizedColumns.map((sanitized, i) => row[columns[i]] || '')
      );

      console.log('Sanitized columns:', sanitizedColumns);
      console.log('Values to insert:', values);
      const colNames = sanitizedColumns.map(c => `\`${c}\``).join(',');
      const placeholders = sanitizedColumns.map(() => '?').join(',');
      const query = `INSERT INTO sheet_entries (${colNames}) VALUES (${placeholders})`;

      for (const val of values) {
        await conn.query(query, val);
      }

      res.json({ message: 'ok', inserted_rows: values.length });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Server error:', err);
    res.status(500).json({ error: err.message || JSON.stringify(err) });
  }
});



app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
