import { useState, useEffect, useCallback } from 'react';
import Dashboard from './components/Dashboard';
import SubscriptionList from './components/SubscriptionList';
import UserManager from './components/UserManager';
import CategoryManager from './components/CategoryManager';
import { getSubscriptions, getUsers, getCategories } from './api';
import type { Subscription, User, Category } from './types';

type Tab = 'dashboard' | 'subscriptions' | 'users' | 'categories';

const NAV: { id: Tab; label: string; icon: string }[] = [
  { id: 'dashboard',     label: 'Dashboard',     icon: '⊞' },
  { id: 'subscriptions', label: 'Subscriptions',  icon: '↻' },
  { id: 'users',         label: 'Users',          icon: '◉' },
  { id: 'categories',    label: 'Categories',     icon: '◈' },
];

export default function App() {
  const [tab, setTab]                     = useState<Tab>('dashboard');
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [users, setUsers]                 = useState<User[]>([]);
  const [categories, setCategories]       = useState<Category[]>([]);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [subs, usrs, cats] = await Promise.all([
        getSubscriptions(),
        getUsers(),
        getCategories(),
      ]);
      setSubscriptions(subs);
      setUsers(usrs);
      setCategories(cats);
      setError('');
    } catch {
      setError('Cannot reach the server. Make sure it is running on port 3001.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // Browser notifications for upcoming renewals
  useEffect(() => {
    if (!('Notification' in window) || subscriptions.length === 0) return;

    const fire = () => {
      const today = new Date();
      subscriptions
        .filter(s => s.status === 'active')
        .forEach(s => {
          const renewal = new Date(s.renewal_date);
          const daysLeft = Math.ceil(
            (renewal.getTime() - today.getTime()) / 86_400_000
          );
          if (daysLeft >= 0 && daysLeft <= s.notify_days_before) {
            new Notification(
              daysLeft === 0 ? `${s.name} renews TODAY` : `${s.name} renews in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`,
              { body: `${s.renewal_date} · ${s.currency} ${Number(s.price).toFixed(2)}` }
            );
          }
        });
    };

    if (Notification.permission === 'granted') {
      fire();
    } else if (Notification.permission === 'default') {
      Notification.requestPermission().then(p => { if (p === 'granted') fire(); });
    }
  }, [subscriptions]);

  if (loading) {
    return (
      <div className="app-loading">
        <div className="spinner" />
        <p>Connecting to server…</p>
      </div>
    );
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-header">
          <span className="logo-icon">◈</span>
          <span className="logo-text">SubTrack</span>
        </div>

        <nav>
          {NAV.map(n => (
            <button
              key={n.id}
              className={`nav-item${tab === n.id ? ' active' : ''}`}
              onClick={() => setTab(n.id)}
            >
              <span className="nav-icon">{n.icon}</span>
              {n.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">SubTrack v1.0</div>
      </aside>

      <main className="main">
        {error && (
          <div className="server-error">
            ⚠ {error}
          </div>
        )}

        {tab === 'dashboard'     && <Dashboard subscriptions={subscriptions} />}
        {tab === 'subscriptions' && (
          <SubscriptionList
            subscriptions={subscriptions}
            users={users}
            categories={categories}
            onRefresh={loadAll}
          />
        )}
        {tab === 'users'      && <UserManager users={users} onRefresh={loadAll} />}
        {tab === 'categories' && <CategoryManager categories={categories} onRefresh={loadAll} />}
      </main>
    </div>
  );
}
