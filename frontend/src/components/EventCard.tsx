import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { EventItem } from '../types';
import { useAuth } from '../AuthContext';
import { eventsApi } from '../api';

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function formatPrice(n: number) {
  if (n === 0) return 'Free';
  return `Rs. ${n.toLocaleString('en-IN')}`;
}

export default function EventCard({ event, onBooked }: { event: EventItem; onBooked: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState(1);
  const [booking, setBooking] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const isPast = new Date(event.date_time) <= new Date();
  const soldOut = event.seats_available <= 0;
  const unavailable = isPast || soldOut;

  const handleBook = async () => {
    if (!user) { navigate('/login'); return; }
    setMsg(null);
    if (!Number.isInteger(tickets) || tickets < 1) {
      setMsg({ type: 'err', text: 'Please enter a valid ticket quantity (at least 1).' });
      return;
    }
    if (tickets > event.seats_available) {
      setMsg({ type: 'err', text: `Only ${event.seats_available} seat(s) are available.` });
      return;
    }
    setBooking(true);
    try {
      await eventsApi.book(event.id, tickets);
      setMsg({ type: 'ok', text: `Booked ${tickets} ticket${tickets > 1 ? 's' : ''} successfully.` });
      setTickets(1);
      onBooked();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message || 'Booking failed' });
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="group bg-white border border-[#e6e1da] rounded-lg p-5 flex flex-col hover:border-[#cfc7bc] hover:shadow-[0_8px_24px_-12px_rgba(0,0,0,0.12)] transition-all">
      <div className="flex items-start justify-between gap-3 mb-4">
        <span className="inline-block text-[10px] font-semibold tracking-[0.16em] uppercase px-2.5 py-1 rounded-full bg-[#f3efe8] text-[#6b6560] border border-[#ebe6de]">
          {event.category}
        </span>
        <span className="text-[11px] text-[#a39d95] font-mono">{event.event_code}</span>
      </div>

      <h3 className="serif text-xl text-[#1a1a1a] leading-snug mb-2 group-hover:text-[#c45d2c] transition-colors">{event.name}</h3>

      <div className="space-y-1.5 text-sm text-[#6b6560] mb-4">
        <p className="flex gap-2"><span className="text-[#a39d95] w-14 shrink-0">Where</span><span className="text-[#3d3a36]">{event.venue}</span></p>
        <p className="flex gap-2"><span className="text-[#a39d95] w-14 shrink-0">When</span><span className="text-[#3d3a36]">{formatDate(event.date_time)}</span></p>
        <p className="flex gap-2"><span className="text-[#a39d95] w-14 shrink-0">Price</span><span className="text-[#1a1a1a] font-medium">{formatPrice(event.ticket_price)}</span></p>
      </div>

      <div className="mt-auto pt-4 border-t border-[#efeae3]">
        <div className="flex items-center justify-between mb-3">
          <span className={`text-xs font-medium ${soldOut ? 'text-[#b04a3a]' : isPast ? 'text-[#8a847d]' : 'text-[#4f7a5a]'}`}>
            {soldOut ? 'Sold out' : isPast ? 'Event started' : `${event.seats_available} seat${event.seats_available === 1 ? '' : 's'} left`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor={`tickets-${event.id}`}>Tickets</label>
          <input
            id={`tickets-${event.id}`}
            type="number"
            min={1}
            max={Math.max(1, event.seats_available)}
            value={tickets}
            onChange={(e) => setTickets(Math.max(1, parseInt(e.target.value || '1', 10)))}
            disabled={unavailable}
            className="w-20 px-3 py-2 rounded-md border border-[#d9d3ca] bg-[#fcfaf7] text-sm disabled:opacity-50 disabled:bg-[#f5f2ed]"
          />
          <button
            onClick={handleBook}
            disabled={unavailable || booking}
            className="flex-1 px-4 py-2 rounded-md bg-[#c45d2c] text-white text-sm font-medium hover:bg-[#a44a20] transition-colors disabled:bg-[#d8d2c9] disabled:text-[#8a847d] disabled:cursor-not-allowed"
          >
            {booking ? 'Booking...' : unavailable ? (soldOut ? 'Sold out' : 'Unavailable') : 'Book tickets'}
          </button>
        </div>

        {msg && (
          <p className={`mt-2 text-xs ${msg.type === 'ok' ? 'text-[#3f7a55]' : 'text-[#b04a3a]'}`}>{msg.text}</p>
        )}
      </div>
    </div>
  );
}
