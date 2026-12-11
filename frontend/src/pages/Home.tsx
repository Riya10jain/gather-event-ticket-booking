import { useEffect, useMemo, useState } from 'react';
import { eventsApi } from '../api';
import type { EventItem } from '../types';
import EventCard from '../components/EventCard';

const CATEGORIES = ['all', 'concert', 'conference', 'sports', 'theatre', 'workshop', 'other'];

export default function Home() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [maxPrice, setMaxPrice] = useState('');
  const [searching, setSearching] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await eventsApi.list();
      setEvents(data.events);
    } catch (err: any) {
      setError(err.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSearching(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (query.trim()) params.name = query.trim();
      if (category !== 'all') params.category = category;
      if (maxPrice) params.max_price = maxPrice;
      const data = await eventsApi.search(params);
      setEvents(data.events);
    } catch (err: any) {
      setError(err.message || 'Search failed');
    } finally {
      setSearching(false);
    }
  };

  const handleReset = () => {
    setQuery('');
    setCategory('all');
    setMaxPrice('');
    load();
  };

  const stats = useMemo(() => {
    const totalSeats = events.reduce((s, e) => s + e.seats_available, 0);
    return { count: events.length, totalSeats };
  }, [events]);

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-[#e6e1da] bg-[#f3efe8]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <p className="text-[11px] tracking-[0.25em] uppercase text-[#8a847d] mb-4">The ticket desk</p>
          <h1 className="serif text-4xl sm:text-5xl md:text-6xl leading-[1.05] tracking-tight text-[#1a1a1a] max-w-3xl">
            Find something <span className="italic text-[#c45d2c]">worth showing up for.</span>
          </h1>
          <p className="mt-5 text-[#6b6560] text-base sm:text-lg max-w-xl leading-relaxed">
            Concerts, conferences, matches, plays — browse upcoming events and book your seats in a few clicks.
          </p>

          <div className="mt-10 flex gap-8 text-sm">
            <div>
              <div className="serif text-2xl text-[#1a1a1a]">{stats.count}</div>
              <div className="text-[#8a847d] mt-0.5">upcoming events</div>
            </div>
            <div className="w-px bg-[#d9d3ca]" />
            <div>
              <div className="serif text-2xl text-[#1a1a1a]">{stats.totalSeats.toLocaleString()}</div>
              <div className="text-[#8a847d] mt-0.5">seats available</div>
            </div>
          </div>
        </div>
      </section>

      {/* Search / filters */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <form onSubmit={handleSearch} className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-end">
          <label className="flex-1">
            <span className="block text-xs font-medium text-[#6b6560] mb-1.5 tracking-wide uppercase">Search</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Event name or keyword..."
              className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-white text-[#1a1a1a] placeholder:text-[#b5aea6] focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]"
            />
          </label>
          <label className="w-full lg:w-48">
            <span className="block text-xs font-medium text-[#6b6560] mb-1.5 tracking-wide uppercase">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-white text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]"
            >
              {CATEGORIES.map((c) => <option key={c} value={c}>{c === 'all' ? 'All categories' : c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
            </select>
          </label>
          <label className="w-full lg:w-40">
            <span className="block text-xs font-medium text-[#6b6560] mb-1.5 tracking-wide uppercase">Max price</span>
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Any"
              className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-white text-[#1a1a1a] placeholder:text-[#b5aea6] focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]"
            />
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={searching} className="px-6 py-3 rounded-md bg-[#1a1a1a] text-white font-medium hover:bg-[#333] transition-colors disabled:opacity-60">
              {searching ? 'Searching...' : 'Search'}
            </button>
            <button type="button" onClick={handleReset} className="px-4 py-3 rounded-md border border-[#d9d3ca] text-[#6b6560] hover:border-[#1a1a1a] hover:text-[#1a1a1a] transition-colors">
              Reset
            </button>
          </div>
        </form>
      </section>

      {/* Events grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-10">
        <div className="flex items-end justify-between mb-6 gap-4">
          <div>
            <h2 className="serif text-2xl sm:text-3xl text-[#1a1a1a]">Upcoming events</h2>
            <p className="text-sm text-[#8a847d] mt-1">Pick an event and reserve your spot.</p>
          </div>
          <button onClick={load} className="text-sm text-[#c45d2c] hover:text-[#a44a20] underline underline-offset-4">Refresh</button>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-md bg-[#fbeae6] border border-[#f2cfc6] text-[#a33a1f] text-sm">{error}</div>
        )}

        {loading ? (
          <div className="py-20 text-center text-[#8a847d]">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="py-20 text-center border border-dashed border-[#d9d3ca] rounded-lg bg-white/50">
            <p className="serif text-2xl text-[#1a1a1a]">No events found</p>
            <p className="text-[#8a847d] mt-2 text-sm">Try adjusting your filters, or check back later.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {events.map((ev) => <EventCard key={ev.id} event={ev} onBooked={load} />)}
          </div>
        )}
      </section>
    </div>
  );
}
