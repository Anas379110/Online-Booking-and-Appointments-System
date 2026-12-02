'use client';

import {useRouter, useSearchParams} from 'next/navigation';
import {useState, type FormEvent} from 'react';

interface DemoAccount {
  label: string;
  email: string;
}

const DEMO_PASSWORD = 'Brand1234!';

export default function AuthForm({
  locale,
  mode,
  labels,
}: {
  locale: string;
  mode: 'login' | 'register';
  labels: {
    title: string;
    subtitle: string;
    brand: string;
    submit: string;
    switchPrompt: string;
    switchAction: string;
    email: string;
    password: string;
    name: string;
    errors: {invalid: string; conflict: string; generic: string};
    demo: {title: string; hint: string; accounts: DemoAccount[]};
  };
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify(mode === 'register' ? {email, password, name} : {email, password}),
      });
      if (res.ok) {
        const next = searchParams.get('next');
        router.push(`/${locale}${next && next.startsWith('/') ? next : '/'}`);
        router.refresh();
        return;
      }
      setError(res.status === 401 ? labels.errors.invalid : res.status === 409 ? labels.errors.conflict : labels.errors.generic);
    } catch {
      setError(labels.errors.generic);
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full rounded-2xl ring-1 ring-souk-sand bg-souk-ivory/50 px-5 py-3.5 font-semibold focus:outline-none focus:ring-2 focus:ring-souk-emerald transition-shadow placeholder:text-souk-ink/40';

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="bg-white rounded-[2rem] ring-1 ring-souk-sand/70 shadow-lift overflow-hidden">
        <div className="bg-souk-emerald px-8 py-5 flex items-center gap-3">
          <span aria-hidden className="w-2.5 h-2.5 rounded-full bg-souk-amber" />
          <span className="text-souk-ivory font-extrabold tracking-wide text-sm">{labels.brand}</span>
        </div>
        <div className="p-8 space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-black">{labels.title}</h1>
          <p className="text-souk-ink/60 font-semibold">{labels.subtitle}</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {mode === 'register' && (
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={labels.name}
              className={inputClass}
            />
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={labels.email}
            dir="ltr"
            className={`${inputClass} text-left`}
          />
          <input
            type="password"
            required
            minLength={mode === 'register' ? 8 : 1}
            maxLength={72}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={labels.password}
            dir="ltr"
            className={`${inputClass} text-left`}
          />
          {error && (
            <p className="text-sm font-bold text-souk-amber bg-souk-amber/10 rounded-2xl px-4 py-3 text-center">{error}</p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-souk-emerald text-souk-ivory font-extrabold text-lg rounded-full py-4 hover:bg-souk-emerald-deep hover:shadow-[0_10px_25px_-8px_rgba(13,92,77,0.5)] active:scale-[0.98] transition-all duration-200 disabled:opacity-50"
          >
            {labels.submit}
          </button>
        </form>
        <p className="text-center text-sm font-semibold text-souk-ink/60">
          {labels.switchPrompt}{' '}
          <a href={`/${locale}${mode === 'login' ? '/register' : '/login'}`} className="text-souk-emerald font-extrabold hover:underline">
            {labels.switchAction}
          </a>
        </p>
        </div>
      </div>

      {labels.demo.accounts.length > 0 && (
      <div className="bg-white rounded-3xl ring-1 ring-souk-sand/70 p-6 space-y-3">
        <p className="font-extrabold text-center">{labels.demo.title}</p>
        <p className="text-xs text-center text-souk-ink/50 font-semibold">{labels.demo.hint}</p>
        <div className="grid gap-2">
          {labels.demo.accounts.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => {
                setEmail(account.email);
                setPassword(DEMO_PASSWORD);
                setError(null);
              }}
              className="flex items-center justify-between rounded-2xl ring-1 ring-souk-sand px-4 py-3 hover:ring-souk-emerald hover:bg-souk-emerald/5 active:scale-[0.98] transition-all"
            >
              <span className="font-bold text-sm">{account.label}</span>
              <span className="text-xs text-souk-ink/50 font-semibold" dir="ltr">{account.email}</span>
            </button>
          ))}
        </div>
      </div>
      )}
    </div>
  );
}
