'use client';

import {useRouter, useSearchParams} from 'next/navigation';
import {useEffect, useMemo, useState} from 'react';
import type {Service, Slot, Staff} from '../lib/api';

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
  conflict: string;
  error: string;
  summary: string;
  minutes: string;
  free: string;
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
  const [serviceId, setServiceId] = useState(searchParams.get('service') ?? services[0]?.id ?? '');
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
  const [message, setMessage] = useState<{kind: 'ok' | 'err'; text: string} | null>(null);

  const service = useMemo(() => services.find((s) => s.id === serviceId), [services, serviceId]);
  const member = useMemo(() => staff.find((s) => s.id === staffId), [staff, staffId]);
  const nameOf = (item: {name: string; nameAr: string}) => (locale === 'ar' ? item.nameAr : item.name);

  useEffect(() => {
    setSlot('');
    setSlots([]);
    if (!serviceId || !staffId || !date) return;
    let cancelled = false;
    setLoadingSlots(true);
    fetch(`/api/availability?serviceId=${serviceId}&staffId=${staffId}&date=${date}`, {cache: 'no-store'})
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
        const fresh = await fetch(`/api/availability?serviceId=${serviceId}&staffId=${staffId}&date=${date}`, {cache: 'no-store'});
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
        setMessage({kind: 'ok', text: labels.successPaid});
      } else {
        setMessage({kind: 'ok', text: labels.success});
      }
      setSlot('');
      setNotes('');
      router.refresh();
    } catch {
      setMessage({kind: 'err', text: labels.error});
    } finally {
      setBusy(false);
    }
  };

  const selectClass = 'w-full rounded-2xl border-2 border-souk-sand bg-white px-4 py-3 font-bold focus:border-souk-emerald outline-none transition-colors';

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
      <div className="space-y-8">
        <div className="space-y-3">
          <h2 className="text-xl font-extrabold">{labels.chooseService}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {services.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setServiceId(item.id)}
                className={`text-start rounded-3xl p-5 border-2 transition-all ${
                  item.id === serviceId ? 'border-souk-emerald bg-white shadow-[0_10px_30px_rgba(13,92,77,0.15)]' : 'border-souk-sand bg-white/60 hover:border-souk-emerald/50'
                }`}
              >
                <p className="font-extrabold">{nameOf(item)}</p>
                <p className="text-sm text-souk-ink/60 font-semibold">
                  {item.durationMin} {labels.minutes} · {item.priceCents === 0 ? labels.free : `$${(item.priceCents / 100).toFixed(0)}`}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-xl font-extrabold">{labels.chooseStaff}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {staff.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStaffId(item.id)}
                className={`text-start rounded-3xl p-5 border-2 transition-all ${
                  item.id === staffId ? 'border-souk-emerald bg-white shadow-[0_10px_30px_rgba(13,92,77,0.15)]' : 'border-souk-sand bg-white/60 hover:border-souk-emerald/50'
                }`}
              >
                <p className="font-extrabold">{nameOf(item)}</p>
                <p className="text-sm text-souk-ink/60 font-semibold">{locale === 'ar' ? item.titleAr : item.title}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-xl font-extrabold">{labels.chooseDate}</h2>
          <input
            type="date"
            value={date}
            min={toDateInput(new Date())}
            onChange={(event) => setDate(event.target.value)}
            className={selectClass}
          />
        </div>

        <div className="space-y-3">
          <h2 className="text-xl font-extrabold">{labels.chooseSlot}</h2>
          {loadingSlots ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {Array.from({length: 8}).map((_, index) => (
                <div key={index} className="h-12 rounded-2xl bg-souk-sand/70 animate-pulse" />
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
                    slot === item.startsAt ? 'bg-souk-emerald text-souk-ivory' : 'bg-white border-2 border-souk-sand hover:border-souk-emerald/60'
                  }`}
                >
                  {new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SY' : 'en-US', {hour: '2-digit', minute: '2-digit', timeZone: 'UTC'}).format(new Date(item.startsAt))}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-souk-ink/60 font-semibold">{labels.noSlots}</p>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="text-xl font-extrabold">{labels.notes}</h2>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder={labels.notesPlaceholder}
            rows={3}
            className={`${selectClass} resize-none`}
          />
        </div>
      </div>

      <aside className="space-y-6">
        <div className="bg-souk-emerald text-souk-ivory rounded-3xl p-8 space-y-4 sticky top-24">
          <h3 className="text-lg font-extrabold">{labels.summary}</h3>
          <div className="space-y-2 text-souk-ivory/85 font-semibold">
            <p>{service ? nameOf(service) : '—'}</p>
            <p>{member ? nameOf(member) : '—'}</p>
            <p>{date}</p>
            <p>
              {slot
                ? new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SY' : 'en-US', {hour: '2-digit', minute: '2-digit', timeZone: 'UTC'}).format(new Date(slot))
                : '—'}
            </p>
            {service && (
              <p className="text-souk-amber text-xl font-extrabold pt-2">
                {service.priceCents === 0 ? labels.free : `$${(service.priceCents / 100).toFixed(2)}`}
              </p>
            )}
          </div>
          {signedIn ? (
            <button
              type="button"
              disabled={!slot || busy}
              onClick={submit}
              className="w-full bg-souk-amber text-souk-ink font-extrabold rounded-full px-6 py-4 hover:bg-souk-sand active:scale-95 transition-all disabled:opacity-40 disabled:pointer-events-none"
            >
              {service && service.priceCents > 0 ? labels.payAndConfirm : labels.confirm}
            </button>
          ) : (
            <a
              href={`/${locale}/login?next=/book`}
              className="block text-center w-full bg-souk-amber text-souk-ink font-extrabold rounded-full px-6 py-4 hover:bg-souk-sand active:scale-95 transition-all"
            >
              {labels.loginRequired}
            </a>
          )}
          {message && (
            <p className={`font-bold ${message.kind === 'ok' ? 'text-souk-sand' : 'text-red-200'}`} role="status">
              {message.text}
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
