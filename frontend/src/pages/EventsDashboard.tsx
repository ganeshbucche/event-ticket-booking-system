import { CalendarX } from 'lucide-react';
import { useState } from 'react';
import { BookTicketModal } from '../components/BookTicketModal';
import { EventCard } from '../components/EventCard';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { EventItem, SearchFilters } from '../types';

interface EventsDashboardProps {
  events: EventItem[];
  loading: boolean;
  isAdmin: boolean;
  includePast?: boolean;
  onToggleIncludePast?: (value: boolean) => void;
  onSearch: (filters: SearchFilters) => void;
  onResetSearch: () => void;
  onBookTickets: (eventId: string, tickets: number) => Promise<void>;
  onOpenEdit: (event: EventItem) => void;
  onOpenAddSeats: (event: EventItem) => void;
  onDeleteEvent: (event: EventItem) => void;
}

export function EventsDashboard({
  events,
  loading,
  isAdmin,
  includePast = false,
  onToggleIncludePast = () => {},
  onSearch,
  onResetSearch,
  onBookTickets,
  onOpenEdit,
  onOpenAddSeats,
  onDeleteEvent
}: EventsDashboardProps) {
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Browse live experiences, filter by category or budget, and reserve your seats instantly.
          </p>
        </div>
        <span className="rounded-full border border-slate-800 bg-slate-900 px-3.5 py-1 text-xs font-medium text-slate-300">
          {events.length} {events.length === 1 ? 'event' : 'events'} shown
        </span>
      </div>

      <SearchFilterBar
        onSearch={onSearch}
        onReset={onResetSearch}
        isAdmin={isAdmin}
        includePast={includePast}
        onToggleIncludePast={onToggleIncludePast}
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
          <CalendarX className="h-10 w-10 text-slate-500" />
          <h2 className="mt-3 text-lg font-semibold text-white">No events match your filters</h2>
          <p className="mt-1 text-sm text-slate-400">
            Try clearing your search filters to see all upcoming events.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              isAdmin={isAdmin}
              onBookClick={(evt) => setBookingEvent(evt)}
              onEditClick={onOpenEdit}
              onAddSeatsClick={onOpenAddSeats}
              onDeleteClick={onDeleteEvent}
            />
          ))}
        </div>
      )}

      {bookingEvent && (
        <BookTicketModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onConfirm={onBookTickets}
        />
      )}
    </section>
  );
}
