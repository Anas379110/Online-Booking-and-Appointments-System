import {getTranslations} from 'next-intl/server';
import EmptyState from '../../../components/EmptyState';
import {CancelMembershipButton, SubscribeButton} from '../../../components/MembershipActions';
import {api, formatPrice} from '../../../lib/api';
import {currentUser} from '../../../lib/session';

export const dynamic = 'force-dynamic';

export default async function MembershipsPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  const [plans, memberships] = await Promise.all([api.plans(), user ? api.myMemberships() : Promise.resolve(null)]);
  const activeMembership = memberships?.find((m) => m.status === 'ACTIVE');

  return (
    <div className="max-w-6xl mx-auto px-4 py-16 space-y-12">
      <div className="space-y-3">
        <h1 className="text-4xl font-extrabold">{t('memberships.title')}</h1>
        <p className="text-lg text-souk-ink/70">{t('memberships.subtitle')}</p>
      </div>

      {activeMembership && (
        <div className="bg-souk-emerald text-souk-ivory rounded-3xl p-8 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-sm font-bold text-souk-sand">{t('memberships.active')}</p>
            <p className="text-2xl font-extrabold">{locale === 'ar' ? activeMembership.plan.nameAr : activeMembership.plan.name}</p>
          </div>
          <div className="w-full sm:w-56">
            <CancelMembershipButton membershipId={activeMembership.id} label={t('memberships.cancel')} />
          </div>
        </div>
      )}

      {plans && plans.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {plans.map((plan) => (
            <div key={plan.id} className="bg-white rounded-3xl p-8 shadow-[0_10px_40px_rgba(28,36,34,0.07)] space-y-5">
              <h2 className="text-2xl font-extrabold">{locale === 'ar' ? plan.nameAr : plan.name}</h2>
              <p className="text-souk-ink/70 font-semibold">
                {plan.visitsPerMonth} {t('memberships.visits')}
              </p>
              <p className="text-3xl font-extrabold text-souk-emerald">
                {formatPrice(plan.priceCents, locale)}
                <span className="text-base text-souk-ink/50 font-bold"> / {t('memberships.perMonth')}</span>
              </p>
              {!activeMembership && (
                <SubscribeButton planId={plan.id} label={t('memberships.subscribe')} signedIn={Boolean(user)} loginHref={`/${locale}/login?next=/memberships`} />
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title={t('memberships.title')} hint="" />
      )}
    </div>
  );
}
