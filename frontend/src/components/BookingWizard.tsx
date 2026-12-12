'use client';

import {useRouter, useSearchParams} from 'next/navigation';
import {useEffect, useMemo, useState} from 'react';
import type {Service, Slot, Staff} from '../lib/api';
import ServiceArt, {kindFor} from './ServiceArt';

interface Labels {
  chooseService: string;
  chooseStaff: string;
  chooseDate: string;
  chooseSlot: string;
  noSlots: string;
  notes: string;
  notesPlaceholder: string;
  confirm: string;
  payAndConfirm: string;
  loginRequired: string;
  success: string;
  successPaid: string;
  successTitle: string;
  viewBookings: string;
  bookAnother: string;
  conflict: string;
  error: string;
  summary: string;
  minutes: string;
  free: string;
  steps: string[];
}

const toDateInput = (date: Date) => date.toISOString().slice(0, 10);

export default function BookingWizard({
  locale,
  services,
  staff,
  signedIn,
  labels,
}: {
  locale: string;
  services: Service[];
  staff: Staff[];
  signedIn: boolean;
  labels: Labels;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [serviceId, setServiceId] = useState(() => {
    const requested = searchParams.get('service');
    return services.find((item) => item.id === requested)?.id ?? services[0]?.id ?? '';
  });
  const [staffId, setStaffId] = useState(staff[0]?.id ?? '');
  const [date, setDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60_000);
    return toDateInput(tomorrow);
  });
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{paid: boolean} | null>(null);
  const [message, setMessage] = useState<{kind: 'ok' | 'err'; text: string} | null>(null);

  const service = useMemo(() => services.find((s) => s.id === serviceId), [services, serviceId]);
  const member = useMemo(() => staff.find((s) => s.id === staffId), [staff, staffId]);
  const nameOf = (item: {name: string; nameAr: string}) => (locale === 'ar' ? item.nameAr : item.name);
  const localeTag = locale === 'ar' ? 'ar-SY' : 'en-US';
  const formatSlot = (value: string) =>
    new Intl.DateTimeFormat(localeTag, {hour: '2-digit', minute: '2-digit', timeZone: 'UTC'}).format(new Date(value));
  const formatDay = (value: string) =>
    new Intl.DateTimeFormat(localeTag, {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'}).format(new Date(`${value}T00:00:00Z`));

  useEffect(() => {
    setSlot('');
    setSlots([]);
    if (!serviceId || !staffId || !date) {
      setLoadingSlots(false);
      return;
    }
    let cancelled = false;
    setLoadingSlots(true);
    fetch(`/api/availability?${new URLSearchParams({serviceId, staffId, date})}`, {cache: 'no-store'})
      .then((res) => (res.ok ? res.json() : {slots: []}))
      .then((data: {slots?: Slot[]}) => {
        if (!cancelled) setSlots(data.slots ?? []);
      })
      .catch(() => {
        if (!cancelled) setSlots([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [serviceId, staffId, date]);

  const submit = async () => {
    if (!slot) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({serviceId, staffId, startsAt: slot, notes: notes || undefined}),
      });
      if (res.status === 401) {
        router.push(`/${locale}/login?next=/book`);
        return;
      }
      if (res.status === 409) {
        setMessage({kind: 'err', text: labels.conflict});
        setSlot('');
        const fresh = await fetch(`/api/availability?${new URLSearchParams({serviceId, staffId, date})}`, {cache: 'no-store'});
        if (fresh.ok) setSlots(((await fresh.json()) as {slots?: Slot[]}).slots ?? []);
        return;
      }
      if (!res.ok) {
        setMessage({kind: 'err', text: labels.error});
        return;
      }
      const booking = (await res.json()) as {id: string; status: string; priceCents: number};
      if (booking.priceCents > 0) {
        const pay = await fetch(`/api/bookings/${booking.id}/pay`, {method: 'POST'});
        if (!pay.ok) {
          setMessage({kind: 'err', text: labels.error});
          return;
        }
        const payData = (await pay.json().catch(() => ({}))) as {checkoutUrl?: string};
        if (payData.checkoutUrl) {
          window.location.assign(payData.checkoutUrl);
          return;
        }
        setDone({paid: true});
      } else {
        setDone({paid: false});
      }
      router.refresh();
    } catch {
      setMessage({kind: 'err', text: labels.error});
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setDone(null);
    setSlot('');
    setNotes('');
    setMessage(null);
  };

  const selectClass =
    'w-full rounded-2xl ring-1 ring-souk-sand bg-white px-5 py-3.5 font-bold focus:outline-none focus:ring-2 focus:ring-souk-emerald transition-shadow';
  const stepDone = [Boolean(service), Boolean(member), Boolean(slot)];
  const currentStep = !service ? 0 : !member ? 1 : 2;

  if (done && service && member) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-[2.5rem] shadow-card p-10 sm:p-14 text-center space-y-8">
        <span className="mx-auto inline-flex h-24 w-24 items-center justify-center rounded-full bg-souk-sage ring-8 ring-souk-ivory">
          <svg viewBox="0 0 24 24" className="h-12 w-12 text-souk-emerald" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </span>
        <div className="space-y-3">
          <h2 className="text-3xl font-black">{labels.successTitle}</h2>
          <p className="text-souk-ink/65 font-semibold text-lg">{done.paid ? labels.successPaid : labels.success}</p>
        </div>
        <div className="bg-souk-ivory rounded-3xl p-6 space-y-3 text-start font-bold text-souk-ink/80">
          <p className="flex justify-between gap-4"><span className="text-souk-ink/50">{labels.steps[0]}</span><span>{nameOf(service)}</span></p>
          <p className="flex justify-between gap-4"><span className="text-souk-ink/50">{labels.steps[1]}</span><span>{nameOf(member)}</span></p>
          <p className="flex justify-between gap-4"><span className="text-souk-ink/50">{labels.steps[2]}</span><span>{formatDay(date)}</span></p>
          <p className="flex justify-between gap-4"><span className="text-souk-ink/50">{labels.steps[3]}</span><span>{slot ? formatSlot(slot) : '—'}</span></p>
        </div>
        <div className="flex flex-wrap justify-center gap-4">
          <a href={`/${locale}/bookings`} className="bg-souk-emerald text-souk-ivory font-extrabold rounded-full px-8 py-3.5 hover:bg-souk-emerald-deep active:scale-95 transition-all">
            {labels.viewBookings}
          </a>
          <button type="button" onClick={reset} className="ring-2 ring-souk-emerald text-souk-emerald font-extrabold rounded-full px-8 py-3.5 hover:bg-souk-sage active:scale-95 transition-all">
            {labels.bookAnother}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <ol className="flex items-center gap-2 sm:gap-4" aria-hidden>
        {labels.steps.map((step, index) => {
          const state = index < currentStep || (index < 3 && stepDone[index]) ? 'done' : index === currentStep ? 'current' : 'todo';
          return (
            <li key={step} className="flex items-center gap-2 sm:gap-4 flex-1 last:flex-none">
              <span
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-black transition-colors ${
                  state === 'done'
                    ? 'bg-souk-emerald text-souk-ivory'
                    : state === 'current'
                      ? 'bg-souk-amber text-souk-ink ring-4 ring-souk-amber/25'
                      : 'bg-souk-sand/70 text-souk-ink/40'
                }`}
              >
                {state === 'done' ? (
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                ) : (
                  index + 1
                )}
              </span>
              <span className={`text-sm font-extrabold hidden sm:block ${state === 'todo' ? 'text-souk-ink/40' : 'text-souk-ink'}`}>{step}</span>
              {index < labels.steps.length - 1 && <span className={`h-0.5 flex-1 rounded-full ${state === 'done' ? 'bg-souk-emerald' : 'bg-souk-sand'}`} />}
            </li>
          );
        })}
      </ol>

      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="space-y-10">
          <div className="space-y-4">
            <h2 className="flex items-center gap-3 text-xl font-extrabold">
              <span aria-hidden className="inline-block w-1.5 h-6 rounded-full bg-souk-amber" />
              {labels.chooseService}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {services.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setServiceId(item.id)}
                  aria-pressed={item.id === serviceId}
                  className={`text-start rounded-3xl overflow-hidden ring-2 transition-all bg-white ${
                    item.id === serviceId ? 'ring-souk-emerald shadow-lift' : 'ring-souk-sand/70 hover:ring-souk-emerald/50 shadow-card'
                  }`}
                >
                  <div className="h-24 overflow-hidden relative">
                    <ServiceArt kind={kindFor(item.slug)} className="w-full h-full" />
                    {item.id === serviceId && (
                      <span className="absolute top-3 end-3 inline-flex h-7 w-7 items-center justify-center rounded-full bg-souk-emerald text-souk-ivory">
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                      </span>
                    )}
                  </div>
                  <div className="p-5 space-y-1">
                    <p className="font-extrabold">{nameOf(item)}</p>
                    <p className="text-sm text-souk-ink/60 font-bold">
                      {item.durationMin} {labels.minutes} · {item.priceCents === 0 ? labels.free : `$${(item.priceCents / 100).toFixed(0)}`}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="flex items-center gap-3 text-xl font-extrabold">
              <span aria-hidden className="inline-block w-1.5 h-6 rounded-full bg-souk-amber" />
              {labels.chooseStaff}
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {staff.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStaffId(item.id)}
                  className={`text-start rounded-3xl p-5 ring-2 transition-all bg-white flex items-center gap-4 ${
                    item.id === staffId ? 'ring-souk-emerald shadow-lift' : 'ring-souk-sand/70 hover:ring-souk-emerald/50 shadow-card'
                  }`}
                >
                  <span className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-black ${item.id === staffId ? 'bg-souk-emerald text-souk-ivory' : 'bg-souk-sage text-souk-emerald-deep'}`}>
                    {nameOf(item).trim().charAt(0)}
                  </span>
                  <span>
                    <span className="block font-extrabold">{nameOf(item)}</span>
                    <span className="block text-sm text-souk-ink/60 font-bold">{locale === 'ar' ? item.titleAr : item.title}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="flex items-center gap-3 text-xl font-extrabold">
              <span aria-hidden className="inline-block w-1.5 h-6 rounded-full bg-souk-amber" />
              {labels.chooseDate}
            </h2>
            <input type="date" value={date} min={toDateInput(new Date())} onChange={(event) => setDate(event.target.value)} className={`${selectClass} max-w-xs`} />
          </div>

          <div className="space-y-4">
            <h2 className="flex items-center gap-3 text-xl font-extrabold">
              <span aria-hidden className="inline-block w-1.5 h-6 rounded-full bg-souk-amber" />
              {labels.chooseSlot}
            </h2>
            {loadingSlots ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {Array.from({length: 8}).map((_, index) => (
                  <div key={index} className="h-12 rounded-2xl bg-souk-sand/60 animate-pulse" />
                ))}
              </div>
            ) : slots.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {slots.map((item) => (
                  <button
                    key={item.startsAt}
                    type="button"
                    onClick={() => setSlot(item.startsAt)}
                    className={`rounded-2xl py-3 font-extrabold transition-all ${
                      slot === item.startsAt
                        ? 'bg-souk-emerald text-souk-ivory shadow-[0_10px_24px_-8px_rgba(13,92,77,0.5)]'
                        : 'bg-white ring-1 ring-souk-sand hover:ring-2 hover:ring-souk-emerald/60'
                    }`}
                  >
                    {formatSlot(item.startsAt)}
                  </button>
                ))}
              </div>
            ) : (
              <p className="rounded-2xl bg-souk-honey/60 ring-1 ring-souk-sand px-5 py-4 text-souk-ink/70 font-bold">{labels.noSlots}</p>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="flex items-center gap-3 text-xl font-extrabold">
              <span aria-hidden className="inline-block w-1.5 h-6 rounded-full bg-souk-amber" />
              {labels.notes}
            </h2>
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder={labels.notesPlaceholder} rows={3} className={`${selectClass} resize-none`} />
          </div>
        </div>

        <aside>
          <div className="bg-souk-emerald text-souk-ivory rounded-[2rem] p-8 space-y-5 sticky top-24 shadow-lift">
            <h3 className="text-lg font-black">{labels.summary}</h3>
            <div className="space-y-3 font-bold text-souk-ivory/85">
              <p className="flex justify-between gap-4"><span className="text-souk-ivory/55">{labels.steps[0]}</span><span className="text-end">{service ? nameOf(service) : '—'}</span></p>
              <p className="flex justify-between gap-4"><span className="text-souk-ivory/55">{labels.steps[1]}</span><span className="text-end">{member ? nameOf(member) : '—'}</span></p>
              <p className="flex justify-between gap-4"><span className="text-souk-ivory/55">{labels.steps[2]}</span><span className="text-end">{formatDay(date)}</span></p>
              <p className="flex justify-between gap-4"><span className="text-souk-ivory/55">{labels.steps[3]}</span><span className="text-end">{slot ? formatSlot(slot) : '—'}</span></p>
            </div>
            <div className="border-t border-dashed border-souk-ivory/25 pt-4">
              {service && (
                <p className="text-souk-amber text-2xl font-black">
                  {service.priceCents === 0 ? labels.free : `$${(service.priceCents / 100).toFixed(2)}`}
                </p>
              )}
            </div>
            {signedIn ? (
              <button
                type="button"
                disabled={!slot || busy}
                onClick={submit}
                className="w-full bg-souk-amber text-souk-ink font-extrabold rounded-full px-6 py-4 text-lg hover:bg-souk-sand active:scale-95 transition-all disabled:opacity-40 disabled:pointer-events-none"
              >
                {busy ? '…' : service && service.priceCents > 0 ? labels.payAndConfirm : labels.confirm}
              </button>
            ) : (
              <a
                href={`/${locale}/login?next=/book`}
                className="block text-center w-full bg-souk-amber text-souk-ink font-extrabold rounded-full px-6 py-4 text-lg hover:bg-souk-sand active:scale-95 transition-all"
              >
                {labels.loginRequired}
              </a>
            )}
            {message && (
              <p className={`font-bold rounded-2xl px-4 py-3 ${message.kind === 'ok' ? 'bg-souk-sage/20 text-souk-sand' : 'bg-red-900/30 text-red-200'}`} role="status">
                {message.text}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
