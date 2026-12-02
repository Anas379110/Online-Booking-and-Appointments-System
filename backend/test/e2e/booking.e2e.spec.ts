import {INestApplication, ValidationPipe} from '@nestjs/common';
import {Test} from '@nestjs/testing';
import {AppModule} from '../../src/app.module';
import {PrismaService} from '../../src/prisma/prisma.service';

// End-to-end booking flow against a real PostgreSQL (disposable local instance).
// Requires DATABASE_URL; the suite reports as failed, not skipped, without it.
describe('booking flow (e2e)', () => {
  let app: INestApplication;
  let base: string;
  let prisma: PrismaService;
  const stamp = Date.now();
  const customerEmail = `customer-${stamp}@example.test`;
  const adminEmail = `admin-${stamp}@example.test`;
  let customerToken: string;
  let adminToken: string;
  let serviceId: string;
  let staffId: string;
  let bookingId: string;
  // A Monday, far in the future, inside seeded working windows (09:00-13:00 UTC).
  const slotStart = '2030-06-03T09:00:00.000Z';

  const call = (path: string, init?: RequestInit) => fetch(`${base}${path}`, init);
  const authed = (token: string, path: string, method: string, body?: unknown) =>
    call(path, {
      method,
      headers: {'content-type': 'application/json', authorization: `Bearer ${token}`},
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required for the booking e2e suite');
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'e2e-test-secret';
    const moduleRef = await Test.createTestingModule({imports: [AppModule]}).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({whitelist: true, forbidNonWhitelisted: true, transform: true}));
    await app.init();
    const server = await app.listen(0, '127.0.0.1');
    const address = server.address();
    if (typeof address === 'string' || !address) throw new Error('no bound address');
    base = `http://127.0.0.1:${address.port}/api/v1`;
    prisma = app.get(PrismaService);

    const register = async (email: string, name: string) => {
      const res = await call('/auth/register', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({email, password: 'correct-horse-9', name}),
      });
      expect(res.status).toBe(201);
      return (await res.json()).token as string;
    };
    customerToken = await register(customerEmail, 'E2E Customer');
    adminToken = await register(adminEmail, 'E2E Admin');
    await prisma.user.update({where: {email: adminEmail}, data: {role: 'ADMIN'}});
    // The first token carries role CUSTOMER in its claims; log in again for an ADMIN token.
    const login = await call('/auth/login', {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({email: adminEmail, password: 'correct-horse-9'}),
    });
    expect(login.status).toBe(200);
    adminToken = (await login.json()).token as string;

    const staff = await prisma.staff.create({
      data: {
        name: 'E2E Therapist',
        nameAr: 'معالج اختباري',
        title: 'Therapist',
        titleAr: 'معالج',
        hours: {create: [{dayOfWeek: 1, startMin: 9 * 60, endMin: 13 * 60}]},
      },
    });
    staffId = staff.id;
    const service = await prisma.service.create({
      data: {
        slug: `e2e-massage-${stamp}`,
        name: 'E2E Massage',
        nameAr: 'مساج اختباري',
        description: 'e2e fixture',
        descriptionAr: 'بيانات اختبار',
        durationMin: 60,
        bufferMin: 15,
        priceCents: 5000,
      },
    });
    serviceId = service.id;
  }, 60_000);

  afterAll(async () => {
    // Fixture staff/service are suite-owned; remove them here (teardown handles user rows).
    // Bookings reference the staff row, so remove suite bookings first or the staff delete fails.
    if (prisma) {
      const suiteBookings = await prisma.booking.findMany({where: {staffId}, select: {id: true}});
      await prisma.payment.deleteMany({where: {bookingId: {in: suiteBookings.map((b) => b.id)}}});
      await prisma.notification.deleteMany({where: {bookingId: {in: suiteBookings.map((b) => b.id)}}});
      await prisma.booking.deleteMany({where: {staffId}});
      await prisma.timeOff.deleteMany({where: {staffId}});
      await prisma.workingHours.deleteMany({where: {staffId}});
      await prisma.staff.delete({where: {id: staffId}}).catch(() => undefined);
      await prisma.service.delete({where: {id: serviceId}}).catch(() => undefined);
    }
    await app?.close();
  });

  it('lists services publicly without a token', async () => {
    const res = await call('/services');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.some((s: {id: string}) => s.id === serviceId)).toBe(true);
  });

  it('requires auth to create a booking', async () => {
    const res = await call('/bookings', {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({serviceId, staffId, startsAt: slotStart}),
    });
    expect(res.status).toBe(401);
  });

  it('reports the slot as available', async () => {
    const res = await call(`/availability?serviceId=${serviceId}&staffId=${staffId}&date=2030-06-03`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.slots.map((s: {startsAt: string}) => s.startsAt)).toContain(slotStart);
  });

  it('creates a pending booking with a payment that requires payment', async () => {
    const res = await authed(customerToken, '/bookings', 'POST', {serviceId, staffId, startsAt: slotStart});
    expect(res.status).toBe(201);
    const body = await res.json();
    bookingId = body.id;
    expect(body.status).toBe('PENDING');
    expect(body.payment.status).toBe('REQUIRES_PAYMENT');
    expect(body.priceCents).toBe(5000);
  });

  it('hides the taken slot from availability', async () => {
    const res = await call(`/availability?serviceId=${serviceId}&staffId=${staffId}&date=2030-06-03`);
    const body = await res.json();
    expect(body.slots.map((s: {startsAt: string}) => s.startsAt)).not.toContain(slotStart);
  });

  it('rejects a double booking of the same slot', async () => {
    const res = await authed(customerToken, '/bookings', 'POST', {serviceId, staffId, startsAt: slotStart});
    expect(res.status).toBe(409);
  });

  it('rejects a slot outside working hours', async () => {
    const res = await authed(customerToken, '/bookings', 'POST', {serviceId, staffId, startsAt: '2030-06-03T14:00:00.000Z'});
    expect(res.status).toBe(409);
  });

  it('blocks another customer from paying for the booking', async () => {
    const other = `other-${stamp}@example.test`;
    const res = await call('/auth/register', {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({email: other, password: 'correct-horse-9', name: 'Other'}),
    });
    const otherToken = (await res.json()).token as string;
    const pay = await authed(otherToken, `/payments/bookings/${bookingId}/pay`, 'POST');
    expect(pay.status).toBe(403);
  });

  it('confirms the booking after simulated payment', async () => {
    const res = await authed(customerToken, `/payments/bookings/${bookingId}/pay`, 'POST');
    expect(res.status).toBe(201);
    const booking = await prisma.booking.findUniqueOrThrow({where: {id: bookingId}, include: {payment: true}});
    expect(booking.status).toBe('CONFIRMED');
    expect(booking.payment?.status).toBe('PAID');
  });

  it('sends a confirmation notification', async () => {
    const notifications = await prisma.notification.findMany({where: {template: 'booking.confirmed'}});
    expect(notifications.length).toBeGreaterThan(0);
  });

  it('cancels the booking and refunds the payment', async () => {
    const res = await authed(customerToken, `/bookings/${bookingId}/cancel`, 'POST');
    expect(res.status).toBe(201);
    const booking = await prisma.booking.findUniqueOrThrow({where: {id: bookingId}, include: {payment: true}});
    expect(booking.status).toBe('CANCELLED');
    expect(booking.payment?.status).toBe('REFUNDED');
  });

  it('lets admins see the overview but blocks customers', async () => {
    const denied = await authed(customerToken, '/admin/overview', 'GET');
    expect(denied.status).toBe(403);
    const allowed = await authed(adminToken, '/admin/overview', 'GET');
    expect(allowed.status).toBe(200);
    const body = await allowed.json();
    expect(typeof body.customers).toBe('number');
  });

  it('accepts a signed webhook idempotently', async () => {
    const payload = {id: `evt-${stamp}`, type: 'payment.failed', data: {bookingId}};
    const send = () =>
      call('/payments/webhook', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify(payload),
      });
    const first = await send();
    expect(first.status).toBe(200);
    expect((await first.json()).duplicate).toBe(false);
    const replay = await send();
    expect(replay.status).toBe(200);
    expect((await replay.json()).duplicate).toBe(true);
  });
});
