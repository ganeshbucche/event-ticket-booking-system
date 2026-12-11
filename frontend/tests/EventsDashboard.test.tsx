import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventsDashboard } from '../src/pages/EventsDashboard';
import { EventItem } from '../src/types';

const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastIso = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const sampleEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CON-101',
    name: 'Synthwave Live',
    venue: 'Skyline Arena',
    category: 'concert',
    dateTime: futureIso,
    ticketPrice: 50,
    seatsAvailable: 12,
    createdAt: futureIso,
    updatedAt: futureIso
  },
  {
    id: 'evt-2',
    eventCode: 'THT-102',
    name: 'Sold Out Theatre',
    venue: 'Lyric Hall',
    category: 'theatre',
    dateTime: futureIso,
    ticketPrice: 70,
    seatsAvailable: 0,
    createdAt: futureIso,
    updatedAt: futureIso
  },
  {
    id: 'evt-3',
    eventCode: 'PST-103',
    name: 'Already Started Workshop',
    venue: 'Loft B',
    category: 'workshop',
    dateTime: pastIso,
    ticketPrice: 25,
    seatsAvailable: 10,
    createdAt: pastIso,
    updatedAt: pastIso
  }
];

describe('EventsDashboard', () => {
  it('renders events and disables Book button for sold-out or already-started events', () => {
    render(
      <EventsDashboard
        events={sampleEvents}
        loading={false}
        isAdmin={false}
        onSearch={vi.fn()}
        onResetSearch={vi.fn()}
        onBookTickets={vi.fn()}
        onOpenEdit={vi.fn()}
        onOpenAddSeats={vi.fn()}
        onDeleteEvent={vi.fn()}
      />
    );

    expect(screen.getByText('Synthwave Live')).toBeInTheDocument();
    expect(screen.getByText('Sold Out Theatre')).toBeInTheDocument();

    const bookButtons = screen.getAllByRole('button', { name: /book|sold out|started/i });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();
  });

  it('opens booking modal, updates total price, and submits ticket count', async () => {
    const user = userEvent.setup();
    const onBookTickets = vi.fn().mockResolvedValue(undefined);

    render(
      <EventsDashboard
        events={[sampleEvents[0]]}
        loading={false}
        isAdmin={false}
        onSearch={vi.fn()}
        onResetSearch={vi.fn()}
        onBookTickets={onBookTickets}
        onOpenEdit={vi.fn()}
        onOpenAddSeats={vi.fn()}
        onDeleteEvent={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: /book tickets/i }));

    const qtyInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '3');

    expect(screen.getByText(/\$150\.00/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(onBookTickets).toHaveBeenCalledWith('evt-1', 3);
  });

  it('shows admin action buttons only when isAdmin is true', () => {
    const { rerender } = render(
      <EventsDashboard
        events={[sampleEvents[0]]}
        loading={false}
        isAdmin={false}
        onSearch={vi.fn()}
        onResetSearch={vi.fn()}
        onBookTickets={vi.fn()}
        onOpenEdit={vi.fn()}
        onOpenAddSeats={vi.fn()}
        onDeleteEvent={vi.fn()}
      />
    );

    expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();

    rerender(
      <EventsDashboard
        events={[sampleEvents[0]]}
        loading={false}
        isAdmin={true}
        onSearch={vi.fn()}
        onResetSearch={vi.fn()}
        onBookTickets={vi.fn()}
        onOpenEdit={vi.fn()}
        onOpenAddSeats={vi.fn()}
        onDeleteEvent={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
  });
});
