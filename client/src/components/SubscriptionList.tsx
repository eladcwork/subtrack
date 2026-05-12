import { useState } from 'react';
import type { Subscription, User, Category } from '../types';
import { deleteSubscription } from '../api';
import SubscriptionForm from './SubscriptionForm';

interface Props {
  subscriptions: Subscription[];
  users: User[];
  categories: Category[];
  onRefresh: () => void;
}

function daysUntil(dateStr: string) {
  return Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86_400_000);
}

export default function SubscriptionList({ subscriptions, users, categories, onRefresh }: Props) {
  const [search,         setSearch]         = useState('');
  const [filterStatus,   setFilterStatus]   = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterUser,     setFilterUser]     = useState('all');
  const [showForm,       setShowForm]       = useState(false);
  const [editing,        setEditing]        = useState<Subscription | null>(null);
  const [sortField,      setSortField]      = useState<'renewal_date' | 'name' | 'price'>('renewal_date');
  const [sortAsc,        setSortAsc]        = useState(true);

  const handleSort = (f: typeof sortField) => {
    if (sortField === f) setSortAsc(a => !a);
    else { setSortField(f); setSortAsc(true); }
  };

  const filtered = subscriptions
    .filter(s => {
      if (filterStatus   !== 'all' && s.status              !== filterStatus)          return false;
      if (filterCategory !== 'all' && String(s.category_id) !== filterCategory)        return false;
      if (filterUser     !== 'all' && String(s.user_id)     !== filterUser)            return false;
      if (search && !s.name.toLowerCase().includes(search.toLowerCase()) &&
          !s.tags.toLowerCase().includes(search.toLowerCase()))                        return false;
      return true;
    })
    .sort((a, b) => {
      let cmp = 0;
      if (sortField === 'renewal_date') cmp = a.renewal_date.localeCompare(b.renewal_date);
      if (sortField === 'name')         cmp = a.name.localeCompare(b.name);
      if (sortField === 'price')        cmp = a.price - b.price;
      return sortAsc ? cmp : -cmp;
    });

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this subscription?')) return;
    await deleteSubscription(id);
    onRefresh();
  };

  const openAdd = () => { setEditing(null); setShowForm(true); };
  const openEdit = (s: Subscription) => { setEditing(s); setShowForm(true); };

  const SortIcon = ({ f }: { f: typeof sortField }) =>
    sortField === f ? <span className="sort-icon">{sortAsc ? '↑' : '↓'}</span> : null;

  const statusCounts = {
    active:    subscriptions.filter(s => s.status === 'active').length,
    paused:    subscriptions.filter(s => s.status === 'paused').length,
    cancelled: subscriptions.filter(s => s.status === 'cancelled').length,
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Subscriptions</h2>
          <div className="status-pills">
            <span className="pill pill-green">{statusCounts.active} active</span>
            <span className="pill pill-yellow">{statusCounts.paused} paused</span>
            <span className="pill pill-red">{statusCounts.cancelled} cancelled</span>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>+ Add Subscription</button>
      </div>

      <div className="filters">
        <input
          className="filter-input"
          placeholder="Search by name or tag…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="filter-select" value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select className="filter-select" value={filterCategory}
          onChange={e => setFilterCategory(e.target.value)}>
          <option value="all">All Categories</option>
          {categories.map(c => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filterUser}
          onChange={e => setFilterUser(e.target.value)}>
          <option value="all">All Users</option>
          {users.map(u => <option key={u.id} value={String(u.id)}>{u.name}</option>)}
        </select>
        {(search || filterStatus !== 'all' || filterCategory !== 'all' || filterUser !== 'all') && (
          <button className="btn btn-ghost btn-sm"
            onClick={() => { setSearch(''); setFilterStatus('all'); setFilterCategory('all'); setFilterUser('all'); }}>
            Clear
          </button>
        )}
      </div>

      <div className="card table-card">
        <table className="table">
          <thead>
            <tr>
              <th className="th-sort" onClick={() => handleSort('name')}>
                Name <SortIcon f="name" />
              </th>
              <th>Category</th>
              <th>User</th>
              <th className="th-sort" onClick={() => handleSort('price')}>
                Price <SortIcon f="price" />
              </th>
              <th>Billing</th>
              <th className="th-sort" onClick={() => handleSort('renewal_date')}>
                Renewal <SortIcon f="renewal_date" />
              </th>
              <th>Status</th>
              <th>Tags</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="empty-row">No subscriptions match the current filters.</td>
              </tr>
            ) : filtered.map(s => {
              const days = daysUntil(s.renewal_date);
              return (
                <tr key={s.id} className={s.status !== 'active' ? 'row-dim' : ''}>
                  <td className="cell-name">
                    {s.category_color && <span className="dot" style={{ background: s.category_color }} />}
                    <span>{s.name}</span>
                  </td>
                  <td>{s.category_name ?? <span className="muted">—</span>}</td>
                  <td>{s.user_name ?? <span className="muted">—</span>}</td>
                  <td className="cell-num">{s.currency} {Number(s.price).toFixed(2)}</td>
                  <td className="cell-cycle">{s.billing_cycle}</td>
                  <td>
                    <span className={days <= 3 ? 'text-danger' : days <= 7 ? 'text-warning' : ''}>
                      {s.renewal_date}
                    </span>
                    {days >= 0 && days <= 14 && (
                      <span className={`days-chip${days <= 3 ? ' urgent' : days <= 7 ? ' soon' : ''}`}>
                        {days === 0 ? 'today' : `${days}d`}
                      </span>
                    )}
                  </td>
                  <td><span className={`badge badge-${s.status}`}>{s.status}</span></td>
                  <td>
                    <div className="tag-list">
                      {s.tags ? s.tags.split(',').map(t => t.trim()).filter(Boolean).map(t => (
                        <span key={t} className="tag">{t}</span>
                      )) : null}
                    </div>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => openEdit(s)}>Edit</button>
                      <button className="btn btn-danger-ghost btn-sm" onClick={() => handleDelete(s.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="table-footer">
          Showing {filtered.length} of {subscriptions.length} subscription{subscriptions.length !== 1 ? 's' : ''}
        </div>
      </div>

      {showForm && (
        <SubscriptionForm
          subscription={editing}
          users={users}
          categories={categories}
          onClose={() => setShowForm(false)}
          onSave={() => { setShowForm(false); onRefresh(); }}
        />
      )}
    </div>
  );
}
