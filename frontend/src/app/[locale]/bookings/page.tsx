import {getTranslations} from 'next-intl/server';
import CancelBookingButton from '../../../components/CancelBookingButton';
import EmptyState from '../../../components/EmptyState';
import SectionHeading from '../../../components/SectionHeading';
import {api, formatPrice, formatTime} from '../../../lib/api';
import {currentUser} from '../../../lib/session';

export const dynamic = 'force-dynamic';

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-souk-honey text-souk-ink ring-1 ring-souk-amber/40',
  CONFIRMED: 'bg-souk-sage text-souk-emerald-deep ring-1 ring-souk-emerald/30',
  CANCELLED: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  COMPLETED: 'bg-souk-sand/70 text-souk-ink ring-1 ring-souk-sand',
  NO_SHOW: 'bg-red-50 text-red-700 ring-1 ring-red-200',
};

export default async function BookingsPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  const bookings = user ? await api.myBookings() : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-16 space-y-10">
      <SectionHeading title={t('bookings.title')} subtitle={t('bookings.subtitle')} />
      {!user ? (
        <EmptyState title={t('bookings.loginRequired')} hint="" ctaHref={`/${locale}/login?next=/bookings`} ctaLabel={t('nav.login')} />
      ) : bookings && bookings.length > 0 ? (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const start = new Date(booking.startsAt);
            const day = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SY' : 'en-US', {day: 'numeric', timeZone: 'UTC'}).format(start);
            const month = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SY' : 'en-US', {month: 'short', timeZone: 'UTC'}).format(start);
            const weekday = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SY' : 'en-US', {weekday: 'long', timeZone: 'UTC'}).format(start);
            return (
              <div key={booking.id} className="bg-white rounded-[2rem] p-5 sm:p-6 shadow-card flex flex-wrap items-center gap-5">
                <div className="shrink-0 w-20 rounded-3xl bg-souk-ivory ring-1 ring-souk-sand py-3 text-center">
                  <p className="text-2xl font-black text-souk-emerald leading-none">{day}</p>
                  <p className="text-sm font-bold text-souk-ink/55 mt-1">{month}</p>
                </div>
                <div className="flex-1 min-w-48 space-y-1">
                  <p className="text-lg font-extrabold">{locale === 'ar' ? booking.service.nameAr : booking.service.name}</p>
                  <p className="text-souk-ink/60 font-semibold">
                    {locale === 'ar' ? booking.staff.nameAr : booking.staff.name} · {weekday} · {formatTime(booking.startsAt, locale)}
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
            );
          })}
        </div>
      ) : (
        <EmptyState title={t('bookings.empty')} hint="" ctaHref={`/${locale}/book`} ctaLabel={t('hero.cta')} />
      )}
    </div>
  );
}
