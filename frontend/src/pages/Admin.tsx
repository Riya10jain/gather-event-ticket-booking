import { useEffect, useState } from 'react';
import { eventsApi } from '../api';
import type { EventItem } from '../types';

const emptyForm = {
  event_code: '',
  name: '',
  venue: '',
  category: 'conference',
  date_time: '',
  ticket_price: '',
  seats_available: '',
};

function toLocalInput(iso: string) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function Admin() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [seatInputs, setSeatInputs] = useState<Record<number, string>>({});

  const load = async () => {
    setLoading(true);
    try {
      // admin sees all events including past via search with no filters
      const data = await eventsApi.search({});
      // sort newest first by date
      setEvents(data.events.sort((a: EventItem, b: EventItem) => +new Date(b.date_time) - +new Date(a.date_time)));
    } catch (err: any) {
      setError(err.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const resetForm = () => { setForm(emptyForm); setEditingId(null); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!form.event_code.trim() || !form.name.trim() || !form.venue.trim() || !form.date_time) {
      setError('Please fill in all required event fields.');
      return;
    }
    const price = Number(form.ticket_price);
    const seats = Number(form.seats_available);
    if (!Number.isFinite(price) || price < 0) {
      setError('Ticket price must be a non-negative number.');
      return;
    }
    if (!Number.isInteger(seats) || seats < 0) {
      setError('Seats available must be a non-negative whole number.');
      return;
    }

    setSaving(true);
    const payload = {
      event_code: form.event_code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      date_time: new Date(form.date_time).toISOString(),
      ticket_price: price,
      seats_available: seats,
    };
    try {
      if (editingId) {
        await eventsApi.update(editingId, payload);
        setNotice('Event updated successfully.');
      } else {
        await eventsApi.create(payload);
        setNotice('Event created successfully.');
      }
      resetForm();
      await load();
    } catch (err: any) {
      setError(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (ev: EventItem) => {
    setEditingId(ev.id);
    setForm({
      event_code: ev.event_code,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      date_time: toLocalInput(ev.date_time),
      ticket_price: String(ev.ticket_price),
      seats_available: String(ev.seats_available),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (id: number) => {
    if (!confirm('Delete this event? This cannot be undone.')) return;
    setError(''); setNotice('');
    try {
      await eventsApi.remove(id);
      setNotice('Event deleted.');
      if (editingId === id) resetForm();
      await load();
    } catch (err: any) {
      setError(err.message || 'Delete failed');
    }
  };

  const addSeats = async (id: number) => {
    const raw = seatInputs[id];
    const seats = Number(raw);
    if (!Number.isInteger(seats) || seats < 1) { setError('Enter a whole number of seats (at least 1).'); return; }
    setError(''); setNotice('');
    try {
      await eventsApi.addSeats(id, seats);
      setNotice(`Added ${seats} seat(s).`);
      setSeatInputs((s) => ({ ...s, [id]: '' }));
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to add seats');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <p className="text-[11px] tracking-[0.25em] uppercase text-[#8a847d] mb-3">Management</p>
      <h1 className="serif text-4xl text-[#1a1a1a] mb-2">Admin dashboard</h1>
      <p className="text-[#6b6560] mb-8">Create, update, and manage events and seating from one place.</p>

      {error && <div className="mb-4 p-4 rounded-md bg-[#fbeae6] border border-[#f2cfc6] text-[#a33a1f] text-sm">{error}</div>}
      {notice && <div className="mb-4 p-4 rounded-md bg-[#edf6f0] border border-[#d5e7da] text-[#2f6a4a] text-sm">{notice}</div>}

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <div className="bg-white border border-[#e6e1da] rounded-lg p-4"><div className="text-xs uppercase tracking-wide text-[#8a847d]">Total events</div><div className="serif text-2xl text-[#1a1a1a] mt-1">{events.length}</div></div>
        <div className="bg-white border border-[#e6e1da] rounded-lg p-4"><div className="text-xs uppercase tracking-wide text-[#8a847d]">Upcoming</div><div className="serif text-2xl text-[#1a1a1a] mt-1">{events.filter(e => new Date(e.date_time) > new Date()).length}</div></div>
        <div className="bg-white border border-[#e6e1da] rounded-lg p-4"><div className="text-xs uppercase tracking-wide text-[#8a847d]">Past</div><div className="serif text-2xl text-[#1a1a1a] mt-1">{events.filter(e => new Date(e.date_time) <= new Date()).length}</div></div>
        <div className="bg-white border border-[#e6e1da] rounded-lg p-4"><div className="text-xs uppercase tracking-wide text-[#8a847d]">Seats open</div><div className="serif text-2xl text-[#1a1a1a] mt-1">{events.reduce((s, e) => s + (e.seats_available || 0), 0)}</div></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
        {/* Form */}
        <div className="lg:col-span-2 bg-white border border-[#e6e1da] rounded-lg p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="serif text-2xl text-[#1a1a1a]">{editingId ? 'Edit event' : 'Add new event'}</h2>
            {editingId && <button onClick={resetForm} className="text-sm text-[#6b6560] underline underline-offset-4">Cancel edit</button>}
          </div>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Event code">
              <input required value={form.event_code} onChange={(e) => set('event_code', e.target.value)} placeholder="e.g. CONF-2026-01" className={inputCls} />
            </Field>
            <Field label="Event name">
              <input required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Event name" className={inputCls} />
            </Field>
            <Field label="Venue">
              <input required value={form.venue} onChange={(e) => set('venue', e.target.value)} placeholder="Venue" className={inputCls} />
            </Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => set('category', e.target.value)} className={inputCls}>
                {['concert','conference','sports','theatre','workshop','other'].map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
              </select>
            </Field>
            <Field label="Date & time">
              <input required type="datetime-local" value={form.date_time} onChange={(e) => set('date_time', e.target.value)} className={inputCls} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Ticket price (Rs.)">
                <input required type="number" min="0" step="0.01" value={form.ticket_price} onChange={(e) => set('ticket_price', e.target.value)} placeholder="0" className={inputCls} />
              </Field>
              <Field label="Seats available">
                <input required type="number" min="0" step="1" value={form.seats_available} onChange={(e) => set('seats_available', e.target.value)} placeholder="0" className={inputCls} />
              </Field>
            </div>
            <button type="submit" disabled={saving} className="w-full py-3 rounded-md bg-[#1a1a1a] text-white font-medium hover:bg-[#333] transition-colors disabled:opacity-60">
              {saving ? 'Saving...' : editingId ? 'Update event' : 'Create event'}
            </button>
          </form>
        </div>

        {/* Event list */}
        <div className="lg:col-span-3">
          <div className="flex items-end justify-between mb-4">
            <h2 className="serif text-2xl text-[#1a1a1a]">All events</h2>
            <span className="text-sm text-[#8a847d]">{events.length} total</span>
          </div>

          {loading ? (
            <p className="text-[#8a847d] py-10">Loading...</p>
          ) : events.length === 0 ? (
            <div className="py-14 text-center border border-dashed border-[#d9d3ca] rounded-lg bg-white/50">
              <p className="serif text-xl text-[#1a1a1a]">No events yet</p>
              <p className="text-sm text-[#8a847d] mt-1">Create your first event using the form.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {events.map((ev) => {
                const past = new Date(ev.date_time) <= new Date();
                return (
                  <div key={ev.id} className="bg-white border border-[#e6e1da] rounded-lg p-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-semibold tracking-[0.14em] uppercase px-2 py-0.5 rounded-full bg-[#f3efe8] text-[#6b6560] border border-[#ebe6de]">{ev.category}</span>
                          <span className="text-[11px] text-[#a39d95] font-mono">{ev.event_code}</span>
                          {past && <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#f6f2ef] text-[#8a847d] border border-[#e6e1da]">past</span>}
                        </div>
                        <h3 className="font-semibold text-[#1a1a1a]">{ev.name}</h3>
                        <p className="text-sm text-[#6b6560]">{ev.venue} &middot; {new Date(ev.date_time).toLocaleString()}</p>
                        <p className="text-sm text-[#6b6560] mt-1">Rs. {Number(ev.ticket_price).toLocaleString('en-IN')} &middot; <span className={ev.seats_available === 0 ? 'text-[#b04a3a] font-medium' : 'text-[#3f7a55] font-medium'}>{ev.seats_available} seats left</span></p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button onClick={() => startEdit(ev)} className="px-3 py-2 text-sm rounded-md border border-[#d9d3ca] hover:border-[#1a1a1a] transition-colors">Edit</button>
                        <button onClick={() => remove(ev.id)} className="px-3 py-2 text-sm rounded-md border border-[#e6d0ca] text-[#a33a1f] hover:bg-[#fbf1ee] transition-colors">Delete</button>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-[#efeae3] flex items-center gap-2">
                      <span className="text-xs text-[#8a847d] mr-1">Add seats:</span>
                      <input
                        type="number" min="1" step="1" placeholder="Qty"
                        value={seatInputs[ev.id] || ''}
                        onChange={(e) => setSeatInputs((s) => ({ ...s, [ev.id]: e.target.value }))}
                        className="w-24 px-3 py-1.5 rounded-md border border-[#d9d3ca] bg-[#fcfaf7] text-sm"
                      />
                      <button onClick={() => addSeats(ev.id)} className="px-3 py-1.5 text-sm rounded-md bg-[#f3efe8] border border-[#e0d9cf] hover:bg-[#ebe6de] text-[#3d3a36]">Add</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-[#3d3a36] mb-1.5">{label}</span>
      {children}
    </label>
  );
}

const inputCls = "w-full px-4 py-2.5 rounded-md border border-[#d9d3ca] bg-white text-[#1a1a1a] placeholder:text-[#b5aea6] focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]";
