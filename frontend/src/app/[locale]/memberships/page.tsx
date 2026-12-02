import {getTranslations} from 'next-intl/server';
import EmptyState from '../../../components/EmptyState';
import SectionHeading from '../../../components/SectionHeading';
import {CancelMembershipButton, SubscribeButton} from '../../../components/MembershipActions';
import ServiceArt from '../../../components/ServiceArt';
import {api, formatPrice} from '../../../lib/api';
import {currentUser} from '../../../lib/session';

export const dynamic = 'force-dynamic';

const TONES = ['bg-souk-honey', 'bg-souk-lilac', 'bg-souk-sage', 'bg-souk-rose'];
const ARTS: Array<'bottle' | 'lotus' | 'stones' | 'candle'> = ['bottle', 'lotus', 'stones', 'candle'];

export default async function MembershipsPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  const [plans, memberships] = await Promise.all([api.plans(), user ? api.myMemberships() : Promise.resolve(null)]);
  const activeMembership = memberships?.find((m) => m.status === 'ACTIVE');

  return (
    <div className="max-w-6xl mx-auto px-4 py-16 space-y-12">
      <SectionHeading title={t('memberships.title')} subtitle={t('memberships.subtitle')} />

      {activeMembership && (
        <div className="bg-souk-emerald text-souk-ivory rounded-[2rem] p-8 shadow-lift flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-sm font-bold text-souk-sand flex items-center gap-2">
              <span aria-hidden className="w-2 h-2 rounded-full bg-souk-amber" />
              {t('memberships.active')}
            </p>
            <p className="text-2xl font-black">{locale === 'ar' ? activeMembership.plan.nameAr : activeMembership.plan.name}</p>
          </div>
          <div className="w-full sm:w-56">
            <CancelMembershipButton membershipId={activeMembership.id} label={t('memberships.cancel')} />
          </div>
        </div>
      )}

      {plans && plans.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan, index) => (
            <div key={plan.id} className="bg-white rounded-[2rem] overflow-hidden shadow-card hover:shadow-lift hover:-translate-y-1 transition-all flex flex-col">
              <div className={`h-28 ${TONES[index % TONES.length]} relative overflow-hidden`}>
                <div className="absolute inset-0 opacity-90">
                  <ServiceArt kind={ARTS[index % ARTS.length]} className="w-full h-full" />
                </div>
                <span className="absolute top-4 start-4 rounded-full bg-white/85 px-3.5 py-1.5 text-sm font-extrabold text-souk-emerald-deep">
                  {plan.visitsPerMonth} {t('memberships.visits')}
                </span>
              </div>
              <div className="p-7 space-y-4 flex flex-col flex-1">
                <h2 className="text-2xl font-extrabold">{locale === 'ar' ? plan.nameAr : plan.name}</h2>
                <p className="text-3xl font-black text-souk-emerald">
                  {formatPrice(plan.priceCents, locale)}
                  <span className="text-base text-souk-ink/50 font-bold"> / {plan.interval === 'YEAR' ? t('memberships.perYear') : t('memberships.perMonth')}</span>
                </p>
                <div className="flex-1" />
                {!activeMembership && (
                  <SubscribeButton planId={plan.id} label={t('memberships.subscribe')} signedIn={Boolean(user)} loginHref={`/${locale}/login?next=/memberships`} />
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title={t('memberships.title')} hint="" />
      )}
    </div>
  );
}
