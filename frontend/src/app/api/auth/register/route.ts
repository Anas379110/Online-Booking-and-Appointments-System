import {NextResponse} from 'next/server';
import {API_BASE, SESSION_COOKIE} from '../../../../lib/session';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({message: 'invalid body'}, {status: 400});
  }
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return NextResponse.json(data, {status: res.status});
  }
  const response = NextResponse.json({user: data.user});
  response.cookies.set(SESSION_COOKIE, data.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
