import {NextResponse} from 'next/server';
import {API_BASE} from '../../../lib/session';

export async function GET(request: Request) {
  const {searchParams} = new URL(request.url);
  const query = searchParams.toString();
  const res = await fetch(`${API_BASE}/availability?${query}`, {cache: 'no-store'});
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, {status: res.status});
}
