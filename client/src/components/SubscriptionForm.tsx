import { useState } from 'react';
import type { Subscription, SubInput, BillingCycle, SubStatus, User, Category } from '../types';
import { createSubscription, updateSubscription } from '../api';

interface Props {
  subscription: Subscription | null;
  users: User[];
  categories: Category[];
  onClose: () => void;
  onSave: () => void;
}

const today = new Date().toISOString().split('T')[0];

const blank: SubInput = {
  name: '',
  start_date: today,
  renewal_date: '',
  price: 0,
  currency: 'USD',
  billing_cycle: 'monthly',
  user_id: null,
  category_id: null,
  notes: '',
  status: 'active',
  notify_days_before: 7,
  tags: '',
};

export default function SubscriptionForm({ subscription, users, categories, onClose, onSave }: Props) {
  const [form, setForm] = useState<SubInput>(
    subscription
      ? {
          name:               subscription.name,
          start_date:         subscription.start_date,
          renewal_date:       subscription.renewal_date,
          price:              subscription.price,
          currency:           subscription.currency,
          billing_cycle:      subscription.billing_cycle,
          user_id:            subscription.user_id,
          category_id:        subscription.category_id,
          notes:              subscription.notes,
          status:             subscription.status,
          notify_days_before: subscription.notify_days_before,
          tags:               subscription.tags,
        }
      : blank
  );
  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState('');

  const set = <K extends keyof SubInput>(k: K, v: SubInput[K]) =>
    setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.renewal_date) {
      setErr('Name and Renewal Date are required.');
      return;
    }
    setSaving(true);
    try {
      if (subscription) {
        await updateSubscription(subscription.id, form);
      } else {
        await createSubscription(form);
      }
      onSave();
    } catch {
      setErr('Failed to save. Is the server running?');
      setSaving(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{subscription ? 'Edit Subscription' : 'New Subscription'}</h3>
          <button className="close-btn" type="button" onClick={onClose}>✕</button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit}>
          {err && <div className="alert-error">{err}</div>}

          <div className="form-row">
            <div className="field flex2">
              <label>Name *</label>
              <input value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="Netflix, Spotify…" required />
            </div>
            <div className="field">
              <label>Status</label>
              <select value={form.status} onChange={e => set('status', e.target.value as SubStatus)}>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label>Price *</label>
              <input type="number" min="0" step="0.01"
                value={form.price}
                onChange={e => set('price', parseFloat(e.target.value) || 0)}
                required />
            </div>
            <div className="field">
              <label>Currency</label>
              <select value={form.currency} onChange={e => set('currency', e.target.value)}>
                <option value="USD">USD $</option>
                <option value="EUR">EUR €</option>
                <option value="GBP">GBP £</option>
                <option value="ILS">ILS ₪</option>
                <option value="CAD">CAD $</option>
                <option value="AUD">AUD $</option>
              </select>
            </div>
            <div className="field">
              <label>Billing Cycle</label>
              <select value={form.billing_cycle} onChange={e => set('billing_cycle', e.target.value as BillingCycle)}>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label>Start Date</label>
              <input type="date" value={form.start_date}
                onChange={e => set('start_date', e.target.value)} />
            </div>
            <div className="field">
              <label>Renewal Date *</label>
              <input type="date" value={form.renewal_date}
                onChange={e => set('renewal_date', e.target.value)} required />
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label>Assigned User</label>
              <select
                value={form.user_id ?? ''}
                onChange={e => set('user_id', e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">None</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Category</label>
              <select
                value={form.category_id ?? ''}
                onChange={e => set('category_id', e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">None</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Notify (days before)</label>
              <input type="number" min="0" max="60"
                value={form.notify_days_before}
                onChange={e => set('notify_days_before', parseInt(e.target.value) || 0)} />
            </div>
          </div>

          <div className="field">
            <label>Tags <span className="hint">comma-separated</span></label>
            <input value={form.tags}
              onChange={e => set('tags', e.target.value)}
              placeholder="family, work, entertainment" />
          </div>

          <div className="field">
            <label>Notes</label>
            <textarea rows={3} value={form.notes}
              onChange={e => set('notes', e.target.value)}
              placeholder="Optional notes…" />
          </div>

          <div className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : subscription ? 'Update' : 'Add Subscription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
