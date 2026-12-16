import {getTranslations} from 'next-intl/server';

export const dynamic = 'force-dynamic';

export default async function PrivacyPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const sections = t.raw('privacy.sections') as {heading: string; paragraphs: string[]}[];
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-10">
      <div className="space-y-3">
        <h1 className="text-3xl font-extrabold flex items-center gap-4">
          <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
          {t('privacy.title')}
        </h1>
        <p className="text-souk-ink/60 font-semibold">{t('privacy.updated')}</p>
      </div>
      {sections.map((section) => (
        <section key={section.heading} className="space-y-3">
          <h2 className="text-xl font-extrabold">{section.heading}</h2>
          {section.paragraphs.map((paragraph, i) => (
            <p key={i} className="leading-loose text-souk-ink/80">{paragraph}</p>
          ))}
        </section>
      ))}
    </div>
  );
}
