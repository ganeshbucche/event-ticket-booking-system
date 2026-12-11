import { Calendar, Edit3, MapPin, Plus, Ticket, Trash2, Users } from 'lucide-react';
import { EventItem } from '../types';

interface EventCardProps {
  event: EventItem;
  isAdmin: boolean;
  onBookClick: (event: EventItem) => void;
  onEditClick: (event: EventItem) => void;
  onAddSeatsClick: (event: EventItem) => void;
  onDeleteClick: (event: EventItem) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  concert: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
  conference: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  workshop: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
};

export function EventCard({
  event,
  isAdmin,
  onBookClick,
  onEditClick,
  onAddSeatsClick,
  onDeleteClick
}: EventCardProps) {
  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const bookDisabled = isPast || isSoldOut;

  const badgeStyle =
    CATEGORY_COLORS[event.category.toLowerCase()] ??
    'bg-slate-700/40 text-slate-300 border-slate-600';

  const formattedDate = new Date(event.dateTime).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-lg transition hover:-translate-y-0.5 hover:border-indigo-500/50 hover:shadow-indigo-500/10">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStyle}`}
          >
            {event.category}
          </span>
          <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h3 className="text-lg font-bold leading-snug text-white group-hover:text-indigo-300 transition">
          {event.name}
        </h3>

        <div className="mt-3 space-y-2 text-sm text-slate-300">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>{formattedDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-400" />
            <span
              className={
                isSoldOut
                  ? 'font-semibold text-rose-400'
                  : event.seatsAvailable <= 20
                  ? 'font-semibold text-amber-300'
                  : 'text-slate-300'
              }
            >
              {isSoldOut ? 'Sold out' : `${event.seatsAvailable} seats available`}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-slate-800 pt-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400">Ticket Price</p>
            <p className="text-xl font-bold text-white">${event.ticketPrice.toFixed(2)}</p>
          </div>

          <button
            type="button"
            disabled={bookDisabled}
            onClick={() => onBookClick(event)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              bookDisabled
                ? 'cursor-not-allowed border border-slate-700 bg-slate-800 text-slate-500'
                : 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-500'
            }`}
          >
            <Ticket className="h-4 w-4" />
            {isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets'}
          </button>
        </div>

        {isAdmin && (
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800/70 pt-3">
            <button
              type="button"
              onClick={() => onAddSeatsClick(event)}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Seats
            </button>
            <button
              type="button"
              onClick={() => onEditClick(event)}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDeleteClick(event)}
              className="flex items-center justify-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
              aria-label={`Delete ${event.name}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
