const express = require('express');
const cors = require('cors');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://notes@localhost:5433/notesdb',
});

const app = express();
app.use(cors());
app.use(express.json());

const init = () =>
  pool.query(`CREATE TABLE IF NOT EXISTS notes (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
  )`);

app.get('/api/notes', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM notes ORDER BY updated_at DESC');
  res.json(rows);
});

app.post('/api/notes', async (req, res) => {
  const { title = '', content = '' } = req.body;
  const { rows } = await pool.query(
    'INSERT INTO notes (title, content) VALUES ($1, $2) RETURNING *', [title, content]);
  res.json(rows[0]);
});

app.put('/api/notes/:id', async (req, res) => {
  const { title = '', content = '' } = req.body;
  const { rows } = await pool.query(
    'UPDATE notes SET title=$1, content=$2, updated_at=now() WHERE id=$3 RETURNING *',
    [title, content, req.params.id]);
  res.json(rows[0]);
});

app.delete('/api/notes/:id', async (req, res) => {
  await pool.query('DELETE FROM notes WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
});

// Serve built React app
const dist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(dist));
app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));

const PORT = process.env.PORT || 5000;
init().then(() => app.listen(PORT, () => console.log(`Notes app on http://localhost:${PORT}`)));
