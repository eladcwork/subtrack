import { useState } from 'react';
import type { User } from '../types';
import { createUser, updateUser, deleteUser } from '../api';

interface Props {
  users: User[];
  onRefresh: () => void;
}

export default function UserManager({ users, onRefresh }: Props) {
  const [editId,  setEditId]  = useState<number | null>(null);
  const [adding,  setAdding]  = useState(false);
  const [name,    setName]    = useState('');
  const [email,   setEmail]   = useState('');
  const [saving,  setSaving]  = useState(false);

  const beginAdd = () => { setAdding(true); setEditId(null); setName(''); setEmail(''); };
  const beginEdit = (u: User) => { setEditId(u.id); setAdding(false); setName(u.name); setEmail(u.email); };
  const cancel = () => { setAdding(false); setEditId(null); };

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (editId !== null) {
        await updateUser(editId, { name, email });
      } else {
        await createUser({ name, email });
      }
      cancel();
      onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    if (!confirm('Delete this user? Their subscriptions will be unassigned.')) return;
    await deleteUser(id);
    onRefresh();
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Users</h2>
          <p className="page-sub">Assign subscriptions to users or household members.</p>
        </div>
        <button className="btn btn-primary" onClick={beginAdd}>+ Add User</button>
      </div>

      <div className="card">
        {adding && (
          <div className="inline-form">
            <input
              placeholder="Full name"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && save()}
              autoFocus
            />
            <input
              placeholder="Email (optional)"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && save()}
            />
            <button className="btn btn-primary btn-sm" onClick={save} disabled={saving}>
              {saving ? '…' : 'Save'}
            </button>
            <button className="btn btn-ghost btn-sm" onClick={cancel}>Cancel</button>
          </div>
        )}
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr><td colSpan={3} className="empty-row">No users yet.</td></tr>
            )}
            {users.map(u => (
              <tr key={u.id}>
                {editId === u.id ? (
                  <>
                    <td><input value={name} onChange={e => setName(e.target.value)} autoFocus /></td>
                    <td><input value={email} onChange={e => setEmail(e.target.value)} /></td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-primary btn-sm" onClick={save} disabled={saving}>
                          {saving ? '…' : 'Save'}
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={cancel}>Cancel</button>
                      </div>
                    </td>
                  </>
                ) : (
                  <>
                    <td>
                      <div className="user-avatar-row">
                        <span className="avatar" style={{ background: stringColor(u.name) }}>
                          {u.name[0].toUpperCase()}
                        </span>
                        {u.name}
                      </div>
                    </td>
                    <td>{u.email || <span className="muted">—</span>}</td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => beginEdit(u)}>Edit</button>
                        <button className="btn btn-danger-ghost btn-sm" onClick={() => remove(u.id)}>Delete</button>
                      </div>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function stringColor(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0xffffffff;
  const hue = Math.abs(h) % 360;
  return `hsl(${hue},55%,50%)`;
}
