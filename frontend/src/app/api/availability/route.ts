import {NextResponse} from 'next/server';
import {API_BASE} from '../../../lib/session';

export async function GET(request: Request) {
  const {searchParams} = new URL(request.url);
  const query = searchParams.toString();
  const res = await fetch(`${API_BASE}/availability?${query}`, {cache: 'no-store'});
  const data = await res.json().catch(() => null);
  const slots = Array.isArray(data) ? data : ((data as {slots?: unknown[]} | null)?.slots ?? []);
  return NextResponse.json({slots}, {status: res.status});
}
