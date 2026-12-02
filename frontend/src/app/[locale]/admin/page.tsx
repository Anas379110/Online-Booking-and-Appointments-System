import {getTranslations} from 'next-intl/server';
import AdminBookingActions from '../../../components/AdminBookingActions';
import EmptyState from '../../../components/EmptyState';
import {api, formatDate, formatPrice, formatTime} from '../../../lib/api';
import {currentUser} from '../../../lib/session';

export const dynamic = 'force-dynamic';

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
      <h1 className="text-4xl font-extrabold">{t('admin.title')}</h1>
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white rounded-3xl p-6 shadow-[0_10px_40px_rgba(28,36,34,0.07)] space-y-2">
            <p className="text-sm font-bold text-souk-ink/50">{stat.label}</p>
            <p className="text-2xl font-extrabold text-souk-emerald">{stat.value}</p>
          </div>
        ))}
      </div>

      <section className="space-y-6">
        <h2 className="text-2xl font-extrabold">{t('admin.bookings')}</h2>
        {bookings && bookings.length > 0 ? (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <div key={booking.id} className="bg-white rounded-3xl p-6 shadow-[0_10px_40px_rgba(28,36,34,0.07)] flex flex-wrap items-center gap-4 justify-between">
                <div className="space-y-1">
                  <p className="font-extrabold">{locale === 'ar' ? booking.service.nameAr : booking.service.name}</p>
                  <p className="text-souk-ink/60 font-semibold text-sm">
                    {locale === 'ar' ? booking.staff.nameAr : booking.staff.name} · {formatDate(booking.startsAt, locale)} · {formatTime(booking.startsAt, locale)} ·{' '}
                    {booking.priceCents === 0 ? t('services.free') : formatPrice(booking.priceCents, locale)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="rounded-full bg-souk-sand px-4 py-2 text-sm font-extrabold">{t(`status.${booking.status}`)}</span>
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
          <EmptyState title={t('bookings.empty')} hint="" />
        )}
      </section>
    </div>
  );
}
