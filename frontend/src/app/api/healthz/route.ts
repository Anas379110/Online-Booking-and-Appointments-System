export const dynamic = 'force-dynamic';

// Check the Next.js process, not the booking API or its database.
export function GET() {
  return Response.json({status: 'ok'}, {headers: {'Cache-Control': 'no-store'}});
}
