import { useEffect, useState } from 'react';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://notetakerbackend.netlify.app').replace(/\/$/, '');

const api = async (url, method = 'GET', body) => {
  const response = await fetch(`${API_BASE_URL}${url}`, {
    method,
    ...(body ? { headers: { 'Content-Type': 'application/json' } } : {}),
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error || data?.message || `Request failed (${response.status})`);
  return data;
};

export default function App() {
  const [notes, setNotes] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const load = async () => {
    try {
      setNotes(await api('/api/notes'));
    } catch (error) {
      setStatus(`Could not load notes: ${error.message}`);
    }
  };
  useEffect(() => { load(); }, []);

  const select = (n) => { setActiveId(n.id); setTitle(n.title); setContent(n.content); setStatus(''); };
  const newNote = () => { setActiveId(null); setTitle(''); setContent(''); setStatus(''); };

  const save = async () => {
    try {
      const n = activeId
        ? await api(`/api/notes/${activeId}`, 'PUT', { title, content })
        : await api('/api/notes', 'POST', { title, content });
      setActiveId(n.id);
      setStatus('Saved ✓');
      load();
    } catch (error) {
      setStatus(`Save failed: ${error.message}`);
    }
  };

  const remove = async () => {
    if (!activeId || !confirm('Delete this note?')) return;
    try {
      await api(`/api/notes/${activeId}`, 'DELETE');
      newNote();
      load();
    } catch (error) {
      setStatus(`Delete failed: ${error.message}`);
    }
  };

  const filtered = notes.filter((n) =>
    (n.title + ' ' + n.content).toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="app">
      <aside>
        <button className="primary" onClick={newNote}>+ New Note</button>
        <input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <ul>
          {filtered.map((n) => (
            <li key={n.id} className={n.id === activeId ? 'active' : ''} onClick={() => select(n)}>
              <strong>{n.title || 'Untitled'}</strong>
              <small>{new Date(n.updated_at).toLocaleString()}</small>
            </li>
          ))}
        </ul>
      </aside>
      <main>
        <input className="title" placeholder="Title" value={title}
          onChange={(e) => { setTitle(e.target.value); setStatus(''); }} />
        <textarea placeholder="Write your note..." value={content}
          onChange={(e) => { setContent(e.target.value); setStatus(''); }}
          onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save(); } }} />
        <div className="bar">
          <button className="primary" onClick={save}>Save (Ctrl+S)</button>
          {activeId && <button className="danger" onClick={remove}>Delete</button>}
          <span>{status}</span>
        </div>
      </main>
    </div>
  );
}
