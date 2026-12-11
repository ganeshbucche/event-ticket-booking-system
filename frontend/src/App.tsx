import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiClient } from './api/client';
import { AddSeatsModal } from './components/AddSeatsModal';
import { AdminEventModal } from './components/AdminEventModal';
import { ActiveTab, Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage } from './pages/AuthPage';
import { EventsDashboard } from './pages/EventsDashboard';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { BookingItem, EventItem, EventPayload, SearchFilters } from './types';

interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  text: string;
}

function AuthenticatedApp() {
  const { user, token, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [includePast, setIncludePast] = useState(false);
  const [activeFilters, setActiveFilters] = useState<SearchFilters | null>(null);

  const [eventModalState, setEventModalState] = useState<{ open: boolean; event: EventItem | null }>({
    open: false,
    event: null
  });
  const [addSeatsTarget, setAddSeatsTarget] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchEvents = useCallback(
    async (filters: SearchFilters | null = activeFilters, pastFlag = includePast) => {
      if (!token) return;
      setLoadingEvents(true);
      try {
        const data = filters
          ? await apiClient.searchEvents(token, filters, pastFlag)
          : await apiClient.listEvents(token, pastFlag);
        setEvents(data);
      } catch (err) {
        notify('error', err instanceof Error ? err.message : 'Failed to load events');
      } finally {
        setLoadingEvents(false);
      }
    },
    [token, activeFilters, includePast, notify]
  );

  const fetchBookings = useCallback(async () => {
    if (!token) return;
    setLoadingBookings(true);
    try {
      const data = await apiClient.myBookings(token);
      setBookings(data);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoadingBookings(false);
    }
  }, [token, notify]);

  useEffect(() => {
    fetchEvents();
    fetchBookings();
  }, [fetchEvents, fetchBookings]);

  if (!user || !token) {
    return null;
  }

  const isAdmin = user.role === 'admin';

  const handleSearch = (filters: SearchFilters) => {
    setActiveFilters(filters);
    fetchEvents(filters, includePast);
  };

  const handleResetSearch = () => {
    setActiveFilters(null);
    fetchEvents(null, includePast);
  };

  const handleToggleIncludePast = (value: boolean) => {
    setIncludePast(value);
    fetchEvents(activeFilters, value);
  };

  const handleBookTickets = async (eventId: string, tickets: number) => {
    await apiClient.bookTickets(token, eventId, tickets);
    notify('success', `Successfully booked ${tickets} ticket(s)!`);
    await Promise.all([fetchEvents(), fetchBookings()]);
  };

  const handleCancelBooking = async (bookingId: string) => {
    try {
      await apiClient.cancelBooking(token, bookingId);
      notify('success', 'Booking cancelled and tickets returned to availability.');
      await Promise.all([fetchEvents(), fetchBookings()]);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to cancel booking');
    }
  };

  const handleSaveEvent = async (payload: EventPayload, existingId?: string) => {
    if (existingId) {
      await apiClient.updateEvent(token, existingId, payload);
      notify('success', `Updated event "${payload.name}"`);
    } else {
      await apiClient.createEvent(token, payload);
      notify('success', `Created event "${payload.name}"`);
    }
    await fetchEvents();
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    const updated = await apiClient.addSeats(token, eventId, seats);
    notify('success', `Added ${seats} seats to "${updated.name}".`);
    await fetchEvents();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiClient.deleteEvent(token, deleteTarget.id);
      notify('success', `Deleted event "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await Promise.all([fetchEvents(), fetchBookings()]);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete event');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenCreateEvent={() => setEventModalState({ open: true, event: null })}
        onLogout={logout}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'events' ? (
          <EventsDashboard
            events={events}
            loading={loadingEvents}
            isAdmin={isAdmin}
            includePast={includePast}
            onToggleIncludePast={handleToggleIncludePast}
            onSearch={handleSearch}
            onResetSearch={handleResetSearch}
            onBookTickets={handleBookTickets}
            onOpenEdit={(evt) => setEventModalState({ open: true, event: evt })}
            onOpenAddSeats={(evt) => setAddSeatsTarget(evt)}
            onDeleteEvent={(evt) => setDeleteTarget(evt)}
          />
        ) : (
          <MyBookingsPage
            bookings={bookings}
            loading={loadingBookings}
            onCancelBooking={handleCancelBooking}
          />
        )}
      </main>

      {eventModalState.open && (
        <AdminEventModal
          initialEvent={eventModalState.event}
          onClose={() => setEventModalState({ open: false, event: null })}
          onSave={handleSaveEvent}
        />
      )}

      {addSeatsTarget && (
        <AddSeatsModal
          event={addSeatsTarget}
          onClose={() => setAddSeatsTarget(null)}
          onAddSeats={handleAddSeats}
        />
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-white">Delete Event?</h2>
            <p className="mt-2 text-sm text-slate-300">
              Are you sure you want to delete <strong>{deleteTarget.name}</strong> (
              {deleteTarget.eventCode})? This cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
              >
                Delete Event
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl ${
            toast.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-200'
              : 'border-rose-500/40 bg-rose-950/90 text-rose-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          )}
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-2 text-slate-400 hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function RootRouter() {
  const { user, login, register } = useAuth();
  if (!user) {
    return <AuthPage onLogin={login} onRegister={register} />;
  }
  return <AuthenticatedApp />;
}

export function App() {
  return (
    <AuthProvider>
      <RootRouter />
    </AuthProvider>
  );
}

export default App;
