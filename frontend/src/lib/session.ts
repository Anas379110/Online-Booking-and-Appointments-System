import {cookies} from 'next/headers';

export const SESSION_COOKIE = 'booking_token';
export const API_BASE = process.env.BOOKING_API_URL ?? 'http://127.0.0.1:3102/api/v1';

/** Current session token from the httpOnly cookie (server components only). */
export async function sessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: 'CUSTOMER' | 'ADMIN';
}

/** Resolves the current user through the backend; null when signed out. */
export async function currentUser(): Promise<SessionUser | null> {
  const token = await sessionToken();
  if (!token) return null;
  try {
    const res = await fetch(`${API_BASE}/auth/me`, {headers: {authorization: `Bearer ${token}`}, cache: 'no-store'});
    if (!res.ok) return null;
    return (await res.json()) as SessionUser;
  } catch {
    return null;
  }
}
