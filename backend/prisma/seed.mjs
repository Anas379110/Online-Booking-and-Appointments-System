// Fictional seed data for the booking platform deployment.
// Every person, business and address below is invented. Payments are simulated.
// The admin password comes from SEED_ADMIN_PASSWORD and is never committed.
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  console.error('SEED_ADMIN_PASSWORD (min 12 chars) is required to seed; it is never published.');
  process.exit(1);
}

const run = async () => {
  const admin = await prisma.user.upsert({
    where: {email: 'admin@rimal-studio.example'},
    update: {},
    create: {
      email: 'admin@rimal-studio.example',
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
      name: 'Rimal Studio Admin',
      role: 'ADMIN',
    },
  });

  const serviceRows = [
    {slug: 'classic-massage', name: 'Classic Massage', nameAr: 'مساج كلاسيكي', description: 'A full-body relaxation massage with warm oils.', descriptionAr: 'مساج استرخائي لكامل الجسم بزيوت دافئة.', durationMin: 60, bufferMin: 15, priceCents: 9000},
    {slug: 'facial-treatment', name: 'Facial Treatment', nameAr: 'عناية بالبشرة', description: 'Deep cleansing facial tailored to your skin.', descriptionAr: 'تنظيف عميق للبشرة يناسب نوعها.', durationMin: 45, bufferMin: 15, priceCents: 7000},
    {slug: 'private-yoga', name: 'Private Yoga Session', nameAr: 'جلسة يوغا خاصة', description: 'One-on-one yoga practice for all levels.', descriptionAr: 'ممارسة يوغا فردية لجميع المستويات.', durationMin: 75, bufferMin: 15, priceCents: 5500},
    {slug: 'wellness-consultation', name: 'Wellness Consultation', nameAr: 'استشارة عافية', description: 'A free first consultation to plan your program.', descriptionAr: 'استشارة أولى مجانية لبناء برنامجك.', durationMin: 30, bufferMin: 10, priceCents: 0},
  ];
  for (const data of serviceRows) {
    await prisma.service.upsert({where: {slug: data.slug}, update: {}, create: data});
  }

  const staffRows = [
    {id: 'seed-layla', name: 'Layla Haddad', nameAr: 'ليلى حداد', title: 'Massage Therapist', titleAr: 'أخصائية مساج', bio: 'Eight years of therapeutic massage practice.', bioAr: 'ثماني سنوات من خبرة المساج العلاجي.'},
    {id: 'seed-omar', name: 'Omar Nasser', nameAr: 'عمر ناصر', title: 'Skin Care Specialist', titleAr: 'أخصائي عناية بالبشرة', bio: 'Certified aesthetician focused on skin health.', bioAr: 'أخصائي تجميل معتمد يركز على صحة البشرة.'},
    {id: 'seed-maya', name: 'Maya Khoury', nameAr: 'مايا خوري', title: 'Yoga Instructor', titleAr: 'مدربة يوغا', bio: 'Teaches mindful movement and breathwork.', bioAr: 'تدرّس الحركة الواعية وتمارين التنفس.'},
  ];
  for (const data of staffRows) {
    const member = await prisma.staff.upsert({where: {id: data.id}, update: {}, create: data});
    await prisma.workingHours.deleteMany({where: {staffId: member.id}});
    // Sunday to Thursday, 09:00-13:00 and 15:00-19:00 (UTC).
    const windows = [0, 1, 2, 3, 4].flatMap((dayOfWeek) => [
      {staffId: member.id, dayOfWeek, startMin: 9 * 60, endMin: 13 * 60},
      {staffId: member.id, dayOfWeek, startMin: 15 * 60, endMin: 19 * 60},
    ]);
    await prisma.workingHours.createMany({data: windows});
  }

  const plans = [
    {slug: 'monthly-calm', name: 'Monthly Calm', nameAr: 'هدوء شهري', priceCents: 14000, interval: 'MONTH', visitsPerMonth: 2},
    {slug: 'quarterly-balance', name: 'Quarterly Balance', nameAr: 'توازن فصلي', priceCents: 36000, interval: 'MONTH', visitsPerMonth: 6},
  ];
  for (const data of plans) {
    await prisma.membershipPlan.upsert({where: {slug: data.slug}, update: {}, create: data});
  }

  console.log(`seeded admin ${admin.email}, ${serviceRows.length} services, ${staffRows.length} staff, ${plans.length} plans`);
};

run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
