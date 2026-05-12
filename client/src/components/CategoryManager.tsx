import { useState } from 'react';
import type { Category } from '../types';
import { createCategory, updateCategory, deleteCategory } from '../api';

interface Props {
  categories: Category[];
  onRefresh: () => void;
}

const PALETTE = [
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#10b981', '#14b8a6', '#3b82f6', '#6366f1',
  '#8b5cf6', '#ec4899', '#6b7280', '#0f172a',
];

function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="palette">
      {PALETTE.map(c => (
        <button
          key={c}
          type="button"
          title={c}
          className={`swatch${value === c ? ' selected' : ''}`}
          style={{ background: c }}
          onClick={() => onChange(c)}
        />
      ))}
    </div>
  );
}

export default function CategoryManager({ categories, onRefresh }: Props) {
  const [editId,  setEditId]  = useState<number | null>(null);
  const [adding,  setAdding]  = useState(false);
  const [name,    setName]    = useState('');
  const [color,   setColor]   = useState(PALETTE[6]);
  const [saving,  setSaving]  = useState(false);

  const beginAdd = () => { setAdding(true); setEditId(null); setName(''); setColor(PALETTE[6]); };
  const beginEdit = (c: Category) => { setEditId(c.id); setAdding(false); setName(c.name); setColor(c.color); };
  const cancel = () => { setAdding(false); setEditId(null); };

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (editId !== null) {
        await updateCategory(editId, { name, color });
      } else {
        await createCategory({ name, color });
      }
      cancel();
      onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    if (!confirm('Delete this category?')) return;
    await deleteCategory(id);
    onRefresh();
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Categories</h2>
          <p className="page-sub">Organize subscriptions by type with color labels.</p>
        </div>
        <button className="btn btn-primary" onClick={beginAdd}>+ Add Category</button>
      </div>

      {adding && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3>New Category</h3>
          <div className="field" style={{ maxWidth: 300, marginBottom: '0.75rem' }}>
            <label>Name</label>
            <input
              placeholder="e.g. Streaming"
              value={name}
              onChange={e => setName(e.target.value)}
              autoFocus
            />
          </div>
          <div className="field" style={{ marginBottom: '1rem' }}>
            <label>Color</label>
            <ColorPicker value={color} onChange={setColor} />
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? 'Saving…' : 'Save Category'}
            </button>
            <button className="btn btn-ghost" onClick={cancel}>Cancel</button>
          </div>
        </div>
      )}

      <div className="cat-grid">
        {categories.length === 0 && (
          <div className="card" style={{ gridColumn: '1/-1', textAlign: 'center' }}>
            <p className="empty">No categories yet. Add one above.</p>
          </div>
        )}
        {categories.map(c => (
          <div key={c.id} className="cat-card">
            {editId === c.id ? (
              <div className="cat-edit-form">
                <input value={name} onChange={e => setName(e.target.value)} autoFocus />
                <ColorPicker value={color} onChange={setColor} />
                <div className="row-actions">
                  <button className="btn btn-primary btn-sm" onClick={save} disabled={saving}>
                    {saving ? '…' : 'Save'}
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={cancel}>Cancel</button>
                </div>
              </div>
            ) : (
              <>
                <div className="cat-card-header">
                  <span className="cat-color-bar" style={{ background: c.color }} />
                  <span className="cat-card-name">{c.name}</span>
                </div>
                <div className="row-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => beginEdit(c)}>Edit</button>
                  <button className="btn btn-danger-ghost btn-sm" onClick={() => remove(c.id)}>Delete</button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
