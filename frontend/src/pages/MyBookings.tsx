import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api';
import type { Booking } from '../types';

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export default function MyBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await bookingsApi.mine();
      setBookings(data.bookings);
    } catch (err: any) {
      setError(err.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const cancel = async (id: number) => {
    const ok = window.confirm('Cancel this booking? Your seats will be returned.');
    if (!ok) return;
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      await bookingsApi.cancel(id);
      setNotice('Booking cancelled and seats were returned.');
      await load();
    } catch (err: any) {
      setError(err.message || 'Cancel failed');
    } finally {
      setBusyId(null);
    }
  };

  const canCancel = (b: Booking) => b.status === 'confirmed' && new Date(b.date_time) > new Date();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <p className="text-[11px] tracking-[0.25em] uppercase text-[#8a847d] mb-3">Your account</p>
      <div className="flex items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="serif text-4xl text-[#1a1a1a]">My bookings</h1>
          <p className="text-[#6b6560] mt-2">Tickets you've reserved, all in one place.</p>
        </div>
        <Link to="/" className="text-sm text-[#c45d2c] underline underline-offset-4">Browse events</Link>
      </div>

      {error && <div className="mb-4 p-4 rounded-md bg-[#fbeae6] border border-[#f2cfc6] text-[#a33a1f] text-sm">{error}</div>}
      {notice && <div className="mb-6 p-4 rounded-md bg-[#edf6f0] border border-[#d5e7da] text-[#2f6a4a] text-sm">{notice}</div>}

      {loading ? (
        <p className="text-[#8a847d] py-10">Loading your bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-[#d9d3ca] rounded-lg bg-white/50">
          <p className="serif text-2xl text-[#1a1a1a]">No bookings yet</p>
          <p className="text-[#8a847d] mt-2 mb-6 text-sm">When you book an event, it will show up here.</p>
          <Link to="/" className="inline-block px-5 py-2.5 rounded-md bg-[#c45d2c] text-white text-sm font-medium hover:bg-[#a44a20]">Explore events</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="bg-white border border-[#e6e1da] rounded-lg p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-[10px] font-semibold tracking-[0.14em] uppercase px-2.5 py-1 rounded-full border ${b.status === 'confirmed' ? 'bg-[#eef6f1] text-[#3f7a55] border-[#d6e8dc]' : 'bg-[#f6f2ef] text-[#8a847d] border-[#e6e1da]'}`}>
                    {b.status}
                  </span>
                  <span className="text-[11px] text-[#a39d95] font-mono">{b.event_code}</span>
                </div>
                <h3 className="serif text-xl text-[#1a1a1a]">{b.event_name}</h3>
                <p className="text-sm text-[#6b6560] mt-1">{b.venue} &middot; {fmtDate(b.date_time)}</p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <span className="text-[#6b6560]">Tickets: <span className="text-[#1a1a1a] font-medium">{b.tickets}</span></span>
                  <span className="text-[#6b6560]">Total: <span className="text-[#1a1a1a] font-medium">Rs. {Number(b.total_price).toLocaleString('en-IN')}</span></span>
                  <span className="text-[#6b6560]">Booked: <span className="text-[#3d3a36]">{fmtDate(b.booked_at)}</span></span>
                </div>
              </div>
              <div className="shrink-0">
                {canCancel(b) ? (
                  <button
                    onClick={() => cancel(b.id)}
                    disabled={busyId === b.id}
                    className="px-4 py-2 rounded-md border border-[#d9b8ae] text-[#a33a1f] text-sm hover:bg-[#fbf1ee] transition-colors disabled:opacity-60"
                  >
                    {busyId === b.id ? 'Cancelling...' : 'Cancel booking'}
                  </button>
                ) : b.status === 'confirmed' ? (
                  <span className="text-xs text-[#8a847d]">Event started</span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
