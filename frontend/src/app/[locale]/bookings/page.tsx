import {getTranslations} from 'next-intl/server';
import CancelBookingButton from '../../../components/CancelBookingButton';
import EmptyState from '../../../components/EmptyState';
import {api, formatDate, formatPrice, formatTime} from '../../../lib/api';
import {currentUser} from '../../../lib/session';

export const dynamic = 'force-dynamic';

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-souk-amber/20 text-souk-ink',
  CONFIRMED: 'bg-souk-emerald/15 text-souk-emerald-deep',
  CANCELLED: 'bg-red-100 text-red-700',
  COMPLETED: 'bg-souk-sand text-souk-ink',
  NO_SHOW: 'bg-red-100 text-red-700',
};

export default async function BookingsPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  const bookings = user ? await api.myBookings() : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-16 space-y-10">
      <h1 className="text-4xl font-extrabold">{t('bookings.title')}</h1>
      {!user ? (
        <EmptyState title={t('bookings.loginRequired')} hint="" />
      ) : bookings && bookings.length > 0 ? (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <div key={booking.id} className="bg-white rounded-3xl p-6 shadow-[0_10px_40px_rgba(28,36,34,0.07)] flex flex-wrap items-center gap-4 justify-between">
              <div className="space-y-1">
                <p className="text-lg font-extrabold">{locale === 'ar' ? booking.service.nameAr : booking.service.name}</p>
                <p className="text-souk-ink/60 font-semibold">
                  {locale === 'ar' ? booking.staff.nameAr : booking.staff.name} · {formatDate(booking.startsAt, locale)} · {formatTime(booking.startsAt, locale)}
                </p>
                <p className="text-souk-emerald font-extrabold">{booking.priceCents === 0 ? t('services.free') : formatPrice(booking.priceCents, locale)}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-4 py-2 text-sm font-extrabold ${STATUS_STYLE[booking.status] ?? 'bg-souk-sand'}`}>
                  {t(`status.${booking.status}`)}
                </span>
                {(booking.status === 'PENDING' || booking.status === 'CONFIRMED') && (
                  <CancelBookingButton bookingId={booking.id} label={t('bookings.cancel')} />
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title={t('bookings.empty')} hint="" />
      )}
    </div>
  );
}
