import {NextResponse} from 'next/server';
import {API_BASE, sessionToken} from '../../../../lib/session';

export async function POST(request: Request) {
  const token = await sessionToken();
  if (!token) return NextResponse.json({message: 'unauthorized'}, {status: 401});
  const body = (await request.json().catch(() => null)) as {planId?: string} | null;
  if (!body?.planId) return NextResponse.json({message: 'invalid body'}, {status: 400});
  const res = await fetch(`${API_BASE}/memberships/plans/${body.planId}/subscribe`, {
    method: 'POST',
    headers: {authorization: `Bearer ${token}`},
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, {status: res.status});
}
