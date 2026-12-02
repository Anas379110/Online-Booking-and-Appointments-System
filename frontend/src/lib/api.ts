import {API_BASE, sessionToken} from './session';

export interface Service {
  id: string;
  slug: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  durationMin: number;
  bufferMin: number;
  priceCents: number;
  currency: string;
}

export interface Staff {
  id: string;
  name: string;
  nameAr: string;
  title: string;
  titleAr: string;
  bio: string | null;
  bioAr: string | null;
}

export interface Slot {
  startsAt: string;
  endsAt: string;
}

export interface Booking {
  id: string;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW';
  startsAt: string;
  endsAt: string;
  priceCents: number;
  currency: string;
  notes: string | null;
  service: Service;
  staff: Staff;
  payment: {status: string} | null;
}

export interface Plan {
  id: string;
  slug: string;
  name: string;
  nameAr: string;
  priceCents: number;
  currency: string;
  interval: string;
  visitsPerMonth: number;
}

export interface AdminOverview {
  bookingsToday: number;
  upcoming: number;
  customers: number;
  services: number;
  staff: number;
  paidCents: number;
}

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {cache: 'no-store'});
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function authedGet<T>(path: string): Promise<T | null> {
  const token = await sessionToken();
  if (!token) return null;
  try {
    const res = await fetch(`${API_BASE}${path}`, {headers: {authorization: `Bearer ${token}`}, cache: 'no-store'});
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const api = {
  services: () => get<Service[]>('/services'),
  staff: () => get<Staff[]>('/staff'),
  plans: () => get<Plan[]>('/memberships/plans'),
  myBookings: () => authedGet<Booking[]>('/bookings/mine'),
  myMemberships: () => authedGet<{id: string; status: string; currentPeriodEnd: string; plan: Plan}[]>('/memberships/mine'),
  adminOverview: () => authedGet<AdminOverview>('/admin/overview'),
  adminBookings: () => authedGet<Booking[]>('/bookings/admin/all'),
};

export function formatPrice(priceCents: number, locale: string): string {
  const amount = priceCents / 100;
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-SY' : 'en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: amount % 1 === 0 ? 0 : 2}).format(amount);
}

export function formatTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SY' : 'en-US', {hour: '2-digit', minute: '2-digit', timeZone: 'UTC'}).format(new Date(iso));
}

export function formatDate(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SY' : 'en-US', {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'}).format(new Date(iso));
}
