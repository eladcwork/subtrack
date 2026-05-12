import type { Subscription } from '../types';

interface Props { subscriptions: Subscription[] }

function toMonthly(s: Subscription) {
  switch (s.billing_cycle) {
    case 'weekly':    return s.price * 4.333;
    case 'monthly':   return s.price;
    case 'quarterly': return s.price / 3;
    case 'yearly':    return s.price / 12;
  }
}

function daysUntil(dateStr: string) {
  return Math.ceil(
    (new Date(dateStr).getTime() - Date.now()) / 86_400_000
  );
}

export default function Dashboard({ subscriptions }: Props) {
  const today    = new Date();
  const active   = subscriptions.filter(s => s.status === 'active');
  const monthly  = active.reduce((sum, s) => sum + toMonthly(s), 0);
  const yearly   = monthly * 12;

  const upcoming = active
    .map(s => ({ ...s, days: daysUntil(s.renewal_date) }))
    .filter(s => s.days >= 0 && s.days <= 30)
    .sort((a, b) => a.days - b.days);

  const thisWeek = upcoming.filter(s => s.days <= 7).length;

  // Spending by category
  const byCategory: Record<string, { total: number; color: string }> = {};
  for (const s of active) {
    const key   = s.category_name ?? 'Uncategorized';
    const color = s.category_color ?? '#6b7280';
    byCategory[key] ??= { total: 0, color };
    byCategory[key].total += toMonthly(s);
  }
  const catEntries = Object.entries(byCategory).sort((a, b) => b[1].total - a[1].total);
  const maxCat     = Math.max(...catEntries.map(([, v]) => v.total), 1);

  return (
    <div className="page">
      <div className="page-header">
        <h2>Dashboard</h2>
        <span className="page-date">
          {today.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </span>
      </div>

      {/* Summary cards */}
      <div className="summary-grid">
        <div className="card summary-card">
          <div className="summary-icon" style={{ background: '#ede9fe' }}>💰</div>
          <div>
            <div className="summary-value">${monthly.toFixed(2)}</div>
            <div className="summary-label">Monthly Cost</div>
          </div>
        </div>
        <div className="card summary-card">
          <div className="summary-icon" style={{ background: '#dbeafe' }}>📅</div>
          <div>
            <div className="summary-value">${yearly.toFixed(2)}</div>
            <div className="summary-label">Yearly Cost</div>
          </div>
        </div>
        <div className="card summary-card">
          <div className="summary-icon" style={{ background: '#dcfce7' }}>✓</div>
          <div>
            <div className="summary-value">{active.length}</div>
            <div className="summary-label">Active</div>
          </div>
        </div>
        <div className="card summary-card">
          <div className="summary-icon" style={{ background: '#fef3c7' }}>⚡</div>
          <div>
            <div className="summary-value">{thisWeek}</div>
            <div className="summary-label">Renewing This Week</div>
          </div>
        </div>
      </div>

      <div className="dashboard-row">
        {/* Upcoming renewals */}
        <div className="card dash-card">
          <h3>Upcoming Renewals <span className="badge-count">{upcoming.length}</span></h3>
          {upcoming.length === 0
            ? <p className="empty">Nothing renewing in the next 30 days.</p>
            : (
              <div className="renewal-list">
                {upcoming.map(s => (
                  <div key={s.id} className="renewal-row">
                    <div className="renewal-left">
                      {s.category_color && <span className="dot" style={{ background: s.category_color }} />}
                      <div>
                        <div className="renewal-name">{s.name}</div>
                        {s.user_name && <div className="renewal-user">{s.user_name}</div>}
                      </div>
                    </div>
                    <div className="renewal-right">
                      <span className="renewal-price">
                        {s.currency} {Number(s.price).toFixed(2)}
                      </span>
                      <span className={`days-chip${s.days <= 3 ? ' urgent' : s.days <= 7 ? ' soon' : ''}`}>
                        {s.days === 0 ? 'Today' : `${s.days}d`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )
          }
        </div>

        {/* Category breakdown */}
        <div className="card dash-card">
          <h3>Spending by Category</h3>
          {catEntries.length === 0
            ? <p className="empty">No subscriptions yet.</p>
            : (
              <div className="cat-chart">
                {catEntries.map(([name, { total, color }]) => (
                  <div key={name} className="cat-row">
                    <span className="cat-label">{name}</span>
                    <div className="cat-track">
                      <div
                        className="cat-fill"
                        style={{ width: `${(total / maxCat) * 100}%`, background: color }}
                      />
                    </div>
                    <span className="cat-value">${total.toFixed(0)}/mo</span>
                  </div>
                ))}
              </div>
            )
          }
        </div>
      </div>

      {/* All active subs table */}
      <div className="card" style={{ marginTop: '1rem' }}>
        <h3>All Active Subscriptions</h3>
        {active.length === 0
          ? <p className="empty">No active subscriptions.</p>
          : (
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>User</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Billing</th>
                  <th>Next Renewal</th>
                  <th>Monthly</th>
                </tr>
              </thead>
              <tbody>
                {active.map(s => {
                  const days = daysUntil(s.renewal_date);
                  return (
                    <tr key={s.id}>
                      <td className="cell-name">
                        {s.category_color && <span className="dot" style={{ background: s.category_color }} />}
                        {s.name}
                      </td>
                      <td>{s.user_name ?? <span className="muted">—</span>}</td>
                      <td>{s.category_name ?? <span className="muted">—</span>}</td>
                      <td className="cell-num">{s.currency} {Number(s.price).toFixed(2)}</td>
                      <td>{s.billing_cycle}</td>
                      <td>
                        <span className={days <= 7 ? (days <= 3 ? 'text-danger' : 'text-warning') : ''}>
                          {s.renewal_date}
                        </span>
                      </td>
                      <td className="cell-num">${toMonthly(s).toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )
        }
      </div>
    </div>
  );
}
