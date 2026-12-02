import {getTranslations} from 'next-intl/server';
import {Suspense} from 'react';
import AuthForm from '../../../components/AuthForm';

export const dynamic = 'force-dynamic';

export default async function LoginPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  return (
    <div className="max-w-6xl mx-auto px-4 py-16 flex justify-center">
      <Suspense>
        <AuthForm
          locale={locale}
          mode="login"
          labels={{
            brand: t('brand'),
            title: t('auth.loginTitle'),
            subtitle: t('auth.loginSubtitle'),
            submit: t('auth.submitLogin'),
            switchPrompt: t('auth.switchToRegister'),
            switchAction: t('auth.createAccount'),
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
