import {PrismaClient} from '@prisma/client';

/**
 * Jest global teardown: removes every row the e2e suites created.
 * Suites namespace fixtures with stamped @example.test emails, and the demo
 * seed (rimal-studio.example / seed-* ids) is never touched.
 */
export default async function globalTeardown(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) return;
  const prisma = new PrismaClient({datasources: {db: {url}}});
  const testUsers = `SELECT id FROM "User" WHERE email LIKE '%@example.test'`;
  try {
    await prisma.$executeRawUnsafe(`DELETE FROM "Notification" WHERE "customerId" IN (${testUsers})`);
    await prisma.$executeRawUnsafe(`DELETE FROM "CustomerMembership" WHERE "customerId" IN (${testUsers})`);
    await prisma.$executeRawUnsafe(
      `DELETE FROM "Payment" WHERE "bookingId" IN (SELECT id FROM "Booking" WHERE "customerId" IN (${testUsers}))`,
    );
    await prisma.$executeRawUnsafe(`DELETE FROM "Booking" WHERE "customerId" IN (${testUsers})`);
    await prisma.$executeRawUnsafe(`DELETE FROM "AuditLog" WHERE "actorId" IN (${testUsers})`);
    await prisma.$executeRawUnsafe(`DELETE FROM "User" WHERE email LIKE '%@example.test'`);
  } finally {
    await prisma.$disconnect();
  }
}
