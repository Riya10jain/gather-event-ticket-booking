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
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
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
    setError('');

    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
      setError('Min price cannot be greater than max price.');
      return;
    }
    if (dateFrom && dateTo && dateFrom > dateTo) {
      setError('Date from cannot be after date to.');
      return;
    }

    setSearching(true);
    try {
      const params: Record<string, string> = {};
      if (query.trim()) params.name = query.trim();
      if (venue.trim()) params.venue = venue.trim();
      if (category !== 'all') params.category = category;
      if (minPrice) params.min_price = minPrice;
      if (maxPrice) params.max_price = maxPrice;
      if (dateFrom) params.date_from = new Date(dateFrom).toISOString();
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        params.date_to = end.toISOString();
      }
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
    setVenue('');
    setCategory('all');
    setMinPrice('');
    setMaxPrice('');
    setDateFrom('');
    setDateTo('');
    setError('');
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
            Concerts, conferences, matches, plays - browse upcoming events and book your seats in a few clicks.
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
        <form onSubmit={handleSearch} className="bg-white border border-[#e6e1da] rounded-lg p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#1a1a1a]">Search & filter events</h2>
              <p className="text-xs text-[#8a847d] mt-0.5">Find events by name, venue, category, date, or price.</p>
            </div>
            <button type="button" onClick={handleReset} className="text-sm text-[#6b6560] hover:text-[#c45d2c] underline underline-offset-4">Clear filters</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-[#6b6560] mb-1.5 tracking-wide uppercase">Event name</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name..."
                className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-[#fcfaf7] text-[#1a1a1a] placeholder:text-[#b5aea6] focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#6b6560] mb-1.5 tracking-wide uppercase">Venue</span>
              <input
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Search by venue..."
                className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-[#fcfaf7] text-[#1a1a1a] placeholder:text-[#b5aea6] focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#6b6560] mb-1.5 tracking-wide uppercase">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-[#fcfaf7] text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c === 'all' ? 'All categories' : c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-[#6b6560] mb-1.5 tracking-wide uppercase">Min price</span>
                <input
                  type="number"
                  min="0"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="0"
                  className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-[#fcfaf7] text-[#1a1a1a] placeholder:text-[#b5aea6] focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-[#6b6560] mb-1.5 tracking-wide uppercase">Max price</span>
                <input
                  type="number"
                  min="0"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Any"
                  className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-[#fcfaf7] text-[#1a1a1a] placeholder:text-[#b5aea6] focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 items-end">
            <label className="block">
              <span className="block text-xs font-medium text-[#6b6560] mb-1.5 tracking-wide uppercase">Date from</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-[#fcfaf7] text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#6b6560] mb-1.5 tracking-wide uppercase">Date to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-4 py-3 rounded-md border border-[#d9d3ca] bg-[#fcfaf7] text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#c45d2c]/30 focus:border-[#c45d2c]"
              />
            </label>
            <div className="xl:col-span-2 flex gap-2 md:justify-end">
              <button type="submit" disabled={searching} className="px-6 py-3 rounded-md bg-[#1a1a1a] text-white font-medium hover:bg-[#333] transition-colors disabled:opacity-60">
                {searching ? 'Searching...' : 'Apply filters'}
              </button>
              <button type="button" onClick={handleReset} className="px-4 py-3 rounded-md border border-[#d9d3ca] text-[#6b6560] hover:border-[#1a1a1a] hover:text-[#1a1a1a] transition-colors">
                Reset
              </button>
            </div>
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
