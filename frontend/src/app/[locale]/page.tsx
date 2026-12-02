import {getTranslations} from 'next-intl/server';
import {Link} from '../../i18n/navigation';
import EmptyState from '../../components/EmptyState';
import {api, formatPrice} from '../../lib/api';

export default async function HomePage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const [services, staff] = await Promise.all([api.services(), api.staff()]);
  const name = (item: {name: string; nameAr: string}) => (locale === 'ar' ? item.nameAr : item.name);
  const text = (item: {description: string; descriptionAr: string}) => (locale === 'ar' ? item.descriptionAr : item.description);

  return (
    <div>
      <section className="bg-souk-emerald text-souk-ivory">
        <div className="max-w-6xl mx-auto px-4 py-24 space-y-8">
          <h1 className="text-4xl sm:text-6xl font-extrabold leading-tight max-w-3xl">{t('hero.title')}</h1>
          <p className="text-lg sm:text-xl text-souk-sand max-w-2xl leading-relaxed">{t('hero.subtitle')}</p>
          <div className="flex flex-wrap items-center gap-6 pt-2">
            <Link
              href="/book"
              className="bg-souk-amber text-souk-ink font-extrabold rounded-full px-8 py-4 text-lg hover:bg-souk-sand active:scale-95 transition-all"
            >
              {t('hero.cta')}
            </Link>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-souk-ivory/85">
              {(t.raw('hero.trust') as string[]).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 pt-20 space-y-10">
        <h2 className="text-3xl font-extrabold">{t('sections.how')}</h2>
        <div className="grid gap-6 sm:grid-cols-3">
          {(t.raw('how.steps') as {title: string; text: string}[]).map((step, index) => (
            <div key={step.title} className="bg-white rounded-3xl p-8 shadow-[0_10px_40px_rgba(28,36,34,0.07)] space-y-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-souk-emerald text-souk-ivory font-extrabold">
                {index + 1}
              </span>
              <h3 className="text-xl font-extrabold">{step.title}</h3>
              <p className="text-souk-ink/70 leading-relaxed">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 pt-20 space-y-10">
        <h2 className="text-3xl font-extrabold">{t('sections.services')}</h2>
        {services && services.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => (
              <div key={service.id} className="bg-white rounded-3xl p-8 shadow-[0_10px_40px_rgba(28,36,34,0.07)] flex flex-col gap-4">
                <h3 className="text-xl font-extrabold">{name(service)}</h3>
                <p className="text-souk-ink/70 leading-relaxed flex-1">{text(service)}</p>
                <div className="flex items-center justify-between text-sm font-bold text-souk-ink/60">
                  <span>
                    {service.durationMin} {t('services.minutes')}
                  </span>
                  <span className="text-souk-emerald text-base">
                    {service.priceCents === 0 ? t('services.free') : formatPrice(service.priceCents, locale)}
                  </span>
                </div>
                <Link
                  href={`/book?service=${service.id}`}
                  className="mt-2 text-center bg-souk-emerald text-souk-ivory rounded-full px-6 py-3 font-extrabold hover:bg-souk-emerald-deep active:scale-95 transition-all"
                >
                  {t('services.book')}
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title={t('services.empty')} hint="" />
        )}
      </section>

      <section className="max-w-6xl mx-auto px-4 pt-20 space-y-10">
        <h2 className="text-3xl font-extrabold">{t('sections.team')}</h2>
        {staff && staff.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-3">
            {staff.map((member) => (
              <div key={member.id} className="bg-souk-sand/60 rounded-3xl p-8 space-y-3">
                <h3 className="text-xl font-extrabold">{name(member)}</h3>
                <p className="text-souk-emerald font-bold text-sm">{locale === 'ar' ? member.titleAr : member.title}</p>
                <p className="text-souk-ink/70 leading-relaxed">{locale === 'ar' ? member.bioAr : member.bio}</p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title={t('team.empty')} hint="" />
        )}
      </section>
    </div>
  );
}
