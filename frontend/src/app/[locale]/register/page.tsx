import {getTranslations} from 'next-intl/server';
import {Suspense} from 'react';
import AuthForm from '../../../components/AuthForm';

export const dynamic = 'force-dynamic';

export default async function RegisterPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  return (
    <div className="max-w-6xl mx-auto px-4 py-16 flex justify-center">
      <Suspense>
        <AuthForm
          locale={locale}
          mode="register"
          labels={{
            brand: t('brand'),
            title: t('auth.registerTitle'),
            subtitle: t('auth.registerSubtitle'),
            submit: t('auth.submitRegister'),
            switchPrompt: t('auth.switchToLogin'),
            switchAction: t('auth.signIn'),
            email: t('auth.email'),
            password: t('auth.password'),
            name: t('auth.name'),
            errors: {invalid: t('auth.invalid'), conflict: t('auth.conflict'), generic: t('auth.generic')},
            demo: {title: '', hint: '', accounts: []},
          }}
        />
      </Suspense>
    </div>
  );
}
