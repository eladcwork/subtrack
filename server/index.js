import express from 'express';
import cors from 'cors';
import { JSONFilePreset } from 'lowdb/node';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dir = dirname(fileURLToPath(import.meta.url));

// ── Database setup ────────────────────────────────────────────────────────────

const DEFAULT = {
  users: [
    { id: 1, name: 'Me', email: '' },
  ],
  categories: [
    { id: 1, name: 'Streaming',  color: '#ef4444' },
    { id: 2, name: 'Software',   color: '#3b82f6' },
    { id: 3, name: 'Utilities',  color: '#10b981' },
    { id: 4, name: 'Gaming',     color: '#8b5cf6' },
    { id: 5, name: 'Other',      color: '#6b7280' },
  ],
  subscriptions: [],
  _seq: { users: 1, categories: 5, subscriptions: 0 },
};

const db = await JSONFilePreset(join(__dir, 'db.json'), DEFAULT);

function nextId(table) {
  db.data._seq[table] = (db.data._seq[table] ?? 0) + 1;
  return db.data._seq[table];
}

// ── Express app ───────────────────────────────────────────────────────────────

const app = express();
app.use(cors());
app.use(express.json());

// ── Users ─────────────────────────────────────────────────────────────────────

app.get('/api/users', (_, res) => {
  res.json([...db.data.users].sort((a, b) => a.name.localeCompare(b.name)));
});

app.post('/api/users', async (req, res) => {
  const { name, email = '' } = req.body;
  const user = { id: nextId('users'), name, email };
  db.data.users.push(user);
  await db.write();
  res.json(user);
});

app.put('/api/users/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name, email = '' } = req.body;
  const u = db.data.users.find(u => u.id === id);
  if (!u) return res.status(404).json({ error: 'Not found' });
  Object.assign(u, { name, email });
  await db.write();
  res.json(u);
});

app.delete('/api/users/:id', async (req, res) => {
  const id = Number(req.params.id);
  db.data.users = db.data.users.filter(u => u.id !== id);
  db.data.subscriptions.forEach(s => { if (s.user_id === id) s.user_id = null; });
  await db.write();
  res.json({ success: true });
});

// ── Categories ────────────────────────────────────────────────────────────────

app.get('/api/categories', (_, res) => {
  res.json([...db.data.categories].sort((a, b) => a.name.localeCompare(b.name)));
});

app.post('/api/categories', async (req, res) => {
  const { name, color = '#6366f1' } = req.body;
  const cat = { id: nextId('categories'), name, color };
  db.data.categories.push(cat);
  await db.write();
  res.json(cat);
});

app.put('/api/categories/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name, color } = req.body;
  const c = db.data.categories.find(c => c.id === id);
  if (!c) return res.status(404).json({ error: 'Not found' });
  Object.assign(c, { name, color });
  await db.write();
  res.json(c);
});

app.delete('/api/categories/:id', async (req, res) => {
  const id = Number(req.params.id);
  db.data.categories = db.data.categories.filter(c => c.id !== id);
  db.data.subscriptions.forEach(s => { if (s.category_id === id) s.category_id = null; });
  await db.write();
  res.json({ success: true });
});

// ── Subscriptions ─────────────────────────────────────────────────────────────

function hydrate(s) {
  const user = s.user_id ? db.data.users.find(u => u.id === s.user_id) : null;
  const cat  = s.category_id ? db.data.categories.find(c => c.id === s.category_id) : null;
  return {
    ...s,
    user_name:      user?.name  ?? null,
    category_name:  cat?.name   ?? null,
    category_color: cat?.color  ?? null,
  };
}

app.get('/api/subscriptions', (_, res) => {
  const subs = db.data.subscriptions
    .map(hydrate)
    .sort((a, b) => a.renewal_date.localeCompare(b.renewal_date));
  res.json(subs);
});

app.post('/api/subscriptions', async (req, res) => {
  const d = req.body;
  const sub = {
    id:                 nextId('subscriptions'),
    name:               d.name,
    start_date:         d.start_date,
    renewal_date:       d.renewal_date,
    price:              Number(d.price) || 0,
    currency:           d.currency || 'USD',
    billing_cycle:      d.billing_cycle || 'monthly',
    user_id:            d.user_id ? Number(d.user_id) : null,
    category_id:        d.category_id ? Number(d.category_id) : null,
    notes:              d.notes || '',
    status:             d.status || 'active',
    notify_days_before: Number(d.notify_days_before) ?? 7,
    tags:               d.tags || '',
    created_at:         new Date().toISOString(),
  };
  db.data.subscriptions.push(sub);
  await db.write();
  res.json(hydrate(sub));
});

app.put('/api/subscriptions/:id', async (req, res) => {
  const id = Number(req.params.id);
  const s  = db.data.subscriptions.find(s => s.id === id);
  if (!s) return res.status(404).json({ error: 'Not found' });
  const d = req.body;
  Object.assign(s, {
    name:               d.name,
    start_date:         d.start_date,
    renewal_date:       d.renewal_date,
    price:              Number(d.price) || 0,
    currency:           d.currency,
    billing_cycle:      d.billing_cycle,
    user_id:            d.user_id ? Number(d.user_id) : null,
    category_id:        d.category_id ? Number(d.category_id) : null,
    notes:              d.notes || '',
    status:             d.status,
    notify_days_before: Number(d.notify_days_before) ?? 7,
    tags:               d.tags || '',
  });
  await db.write();
  res.json(hydrate(s));
});

app.delete('/api/subscriptions/:id', async (req, res) => {
  const id = Number(req.params.id);
  db.data.subscriptions = db.data.subscriptions.filter(s => s.id !== id);
  await db.write();
  res.json({ success: true });
});

// ── Start ─────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`[server] http://localhost:${PORT}`));
