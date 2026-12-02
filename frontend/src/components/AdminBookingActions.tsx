'use client';

import {useRouter} from 'next/navigation';
import {useState} from 'react';

export default function AdminBookingActions({
  bookingId,
  status,
  labels,
}: {
  bookingId: string;
  status: string;
  labels: {confirm: string; complete: string; noShow: string; cancel: string};
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const act = async (next: string) => {
    setBusy(true);
    try {
      await fetch(`/api/admin/bookings/${bookingId}/status`, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({status: next}),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const button = 'rounded-full border-2 border-souk-sand px-4 py-2 text-sm font-extrabold hover:border-souk-emerald active:scale-95 transition-all disabled:opacity-40';

  return (
    <div className="flex flex-wrap gap-2">
      {status === 'PENDING' && (
        <button type="button" disabled={busy} onClick={() => act('CONFIRMED')} className={button}>
          {labels.confirm}
        </button>
      )}
      {status === 'CONFIRMED' && (
        <>
          <button type="button" disabled={busy} onClick={() => act('COMPLETED')} className={button}>
            {labels.complete}
          </button>
          <button type="button" disabled={busy} onClick={() => act('NO_SHOW')} className={button}>
            {labels.noShow}
          </button>
        </>
      )}
      {(status === 'PENDING' || status === 'CONFIRMED') && (
        <button type="button" disabled={busy} onClick={() => act('CANCELLED')} className={`${button} border-red-300 text-red-700 hover:bg-red-50`}>
          {labels.cancel}
        </button>
      )}
    </div>
  );
}
