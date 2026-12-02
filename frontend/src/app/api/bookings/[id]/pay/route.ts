import {NextResponse} from 'next/server';
import {API_BASE, sessionToken} from '../../../../../lib/session';

export async function POST(_request: Request, {params}: {params: Promise<{id: string}>}) {
  const token = await sessionToken();
  if (!token) return NextResponse.json({message: 'unauthorized'}, {status: 401});
  const {id} = await params;
  const res = await fetch(`${API_BASE}/payments/bookings/${id}/pay`, {
    method: 'POST',
    headers: {authorization: `Bearer ${token}`},
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, {status: res.status});
}
