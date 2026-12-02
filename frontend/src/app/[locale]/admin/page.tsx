import {getTranslations} from 'next-intl/server';
import AdminBookingActions from '../../../components/AdminBookingActions';
import EmptyState from '../../../components/EmptyState';
import SectionHeading from '../../../components/SectionHeading';
import {api, formatDate, formatPrice, formatTime} from '../../../lib/api';
import {currentUser} from '../../../lib/session';

export const dynamic = 'force-dynamic';

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-souk-honey text-souk-ink ring-1 ring-souk-amber/40',
  CONFIRMED: 'bg-souk-sage text-souk-emerald-deep ring-1 ring-souk-emerald/30',
  CANCELLED: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  COMPLETED: 'bg-souk-sand/70 text-souk-ink ring-1 ring-souk-sand',
  NO_SHOW: 'bg-red-50 text-red-700 ring-1 ring-red-200',
};

const STAT_TONES = ['bg-souk-honey', 'bg-souk-sage', 'bg-souk-rose', 'bg-souk-sky', 'bg-souk-lilac', 'bg-souk-sand/70'];

export default async function AdminPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  if (user?.role !== 'ADMIN') {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16">
        <EmptyState title={t('admin.forbidden')} hint="" />
      </div>
    );
  }
  const [overview, bookings] = await Promise.all([api.adminOverview(), api.adminBookings()]);

  const stats = [
    {label: t('admin.bookingsToday'), value: overview?.bookingsToday ?? 0},
    {label: t('admin.upcoming'), value: overview?.upcoming ?? 0},
    {label: t('admin.customers'), value: overview?.customers ?? 0},
    {label: t('admin.services'), value: overview?.services ?? 0},
    {label: t('admin.staff'), value: overview?.staff ?? 0},
    {label: t('admin.revenue'), value: formatPrice(overview?.paidCents ?? 0, locale)},
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-16 space-y-12">
      <SectionHeading title={t('admin.title')} />
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((stat, index) => (
          <div key={stat.label} className="bg-white rounded-3xl p-5 shadow-card space-y-3">
            <span aria-hidden className={`inline-block h-2.5 w-8 rounded-full ${STAT_TONES[index % STAT_TONES.length]}`} />
            <p className="text-2xl font-black text-souk-emerald">{stat.value}</p>
            <p className="text-sm font-bold text-souk-ink/50">{stat.label}</p>
          </div>
        ))}
      </div>

      <section className="space-y-6">
        <SectionHeading title={t('admin.bookings')} />
        {bookings && bookings.length > 0 ? (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <div key={booking.id} className="bg-white rounded-[2rem] p-6 shadow-card flex flex-wrap items-center gap-4 justify-between">
                <div className="space-y-1">
                  <p className="font-extrabold">{locale === 'ar' ? booking.service.nameAr : booking.service.name}</p>
                  <p className="text-souk-ink/60 font-semibold text-sm">
                    {locale === 'ar' ? booking.staff.nameAr : booking.staff.name} · {formatDate(booking.startsAt, locale)} · {formatTime(booking.startsAt, locale)} ·{' '}
                    {booking.priceCents === 0 ? t('services.free') : formatPrice(booking.priceCents, locale)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`rounded-full px-4 py-2 text-sm font-extrabold ${STATUS_STYLE[booking.status] ?? 'bg-souk-sand'}`}>
                    {t(`status.${booking.status}`)}
                  </span>
                  <AdminBookingActions
                    bookingId={booking.id}
                    status={booking.status}
                    labels={{confirm: t('admin.confirm'), complete: t('admin.complete'), noShow: t('admin.noShow'), cancel: t('admin.cancel')}}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title={t('admin.emptyBookings')} hint="" />
        )}
      </section>
    </div>
  );
}
