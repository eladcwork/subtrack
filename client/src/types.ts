export type BillingCycle = 'weekly' | 'monthly' | 'quarterly' | 'yearly';
export type SubStatus = 'active' | 'paused' | 'cancelled';

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Category {
  id: number;
  name: string;
  color: string;
}

export interface Subscription {
  id: number;
  name: string;
  start_date: string;
  renewal_date: string;
  price: number;
  currency: string;
  billing_cycle: BillingCycle;
  user_id: number | null;
  user_name: string | null;
  category_id: number | null;
  category_name: string | null;
  category_color: string | null;
  notes: string;
  status: SubStatus;
  notify_days_before: number;
  tags: string;
  created_at: string;
}

export interface SubInput {
  name: string;
  start_date: string;
  renewal_date: string;
  price: number;
  currency: string;
  billing_cycle: BillingCycle;
  user_id: number | null;
  category_id: number | null;
  notes: string;
  status: SubStatus;
  notify_days_before: number;
  tags: string;
}
