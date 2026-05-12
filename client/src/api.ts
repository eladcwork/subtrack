import type { Subscription, SubInput, User, Category } from './types';

const API = '/api';

async function req<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const getSubscriptions = () => req<Subscription[]>('/subscriptions');
export const createSubscription = (d: SubInput) =>
  req<Subscription>('/subscriptions', { method: 'POST', body: JSON.stringify(d) });
export const updateSubscription = (id: number, d: SubInput) =>
  req<Subscription>(`/subscriptions/${id}`, { method: 'PUT', body: JSON.stringify(d) });
export const deleteSubscription = (id: number) =>
  req<{ success: boolean }>(`/subscriptions/${id}`, { method: 'DELETE' });

export const getUsers = () => req<User[]>('/users');
export const createUser = (d: Omit<User, 'id'>) =>
  req<User>('/users', { method: 'POST', body: JSON.stringify(d) });
export const updateUser = (id: number, d: Omit<User, 'id'>) =>
  req<User>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(d) });
export const deleteUser = (id: number) =>
  req<{ success: boolean }>(`/users/${id}`, { method: 'DELETE' });

export const getCategories = () => req<Category[]>('/categories');
export const createCategory = (d: Omit<Category, 'id'>) =>
  req<Category>('/categories', { method: 'POST', body: JSON.stringify(d) });
export const updateCategory = (id: number, d: Omit<Category, 'id'>) =>
  req<Category>(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(d) });
export const deleteCategory = (id: number) =>
  req<{ success: boolean }>(`/categories/${id}`, { method: 'DELETE' });
