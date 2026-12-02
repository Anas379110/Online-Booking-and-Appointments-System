import {getTranslations} from 'next-intl/server';
import {Suspense} from 'react';
import BookingWizard from '../../../components/BookingWizard';
import {api} from '../../../lib/api';
import {currentUser} from '../../../lib/session';

export const dynamic = 'force-dynamic';

export default async function BookPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const [services, staff, user] = await Promise.all([api.services(), api.staff(), currentUser()]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-16 space-y-10">
      <h1 className="text-4xl font-extrabold">{t('booking.title')}</h1>
      <Suspense>
        <BookingWizard
          locale={locale}
          services={services ?? []}
          staff={staff ?? []}
          signedIn={Boolean(user)}
          labels={{
            chooseService: t('booking.chooseService'),
            chooseStaff: t('booking.chooseStaff'),
            chooseDate: t('booking.chooseDate'),
            chooseSlot: t('booking.chooseSlot'),
            noSlots: t('booking.noSlots'),
            notes: t('booking.notes'),
            notesPlaceholder: t('booking.notesPlaceholder'),
            confirm: t('booking.confirm'),
            payAndConfirm: t('booking.payAndConfirm'),
            loginRequired: t('booking.loginRequired'),
            success: t('booking.success'),
            successPaid: t('booking.successPaid'),
            conflict: t('booking.conflict'),
            error: t('booking.error'),
            summary: t('booking.summary'),
            minutes: t('services.minutes'),
            free: t('services.free'),
          }}
        />
      </Suspense>
    </div>
  );
}
