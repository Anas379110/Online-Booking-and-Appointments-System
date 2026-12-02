'use client';

import {useRouter} from 'next/navigation';
import {useState} from 'react';

export default function CancelBookingButton({bookingId, label}: {bookingId: string; label: string}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await fetch(`/api/bookings/${bookingId}/cancel`, {method: 'POST'});
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
      className="rounded-full border-2 border-red-300 text-red-700 px-5 py-2 text-sm font-extrabold hover:bg-red-50 active:scale-95 transition-all disabled:opacity-40"
    >
      {label}
    </button>
  );
}
