import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MyBookingsPage } from '../src/pages/MyBookingsPage';
import { BookingItem } from '../src/types';

const futureIso = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
const pastIso = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const bookings: BookingItem[] = [
  {
    id: 'bk-1',
    userId: 'usr-1',
    eventId: 'evt-1',
    tickets: 2,
    totalPrice: 130,
    bookedAt: new Date().toISOString(),
    status: 'confirmed',
    event: {
      id: 'evt-1',
      eventCode: 'CON-101',
      name: 'Upcoming Concert',
      venue: 'Arena A',
      category: 'concert',
      dateTime: futureIso,
      ticketPrice: 65
    }
  },
  {
    id: 'bk-2',
    userId: 'usr-1',
    eventId: 'evt-2',
    tickets: 1,
    totalPrice: 40,
    bookedAt: new Date().toISOString(),
    status: 'cancelled',
    event: {
      id: 'evt-2',
      eventCode: 'THT-202',
      name: 'Cancelled Play',
      venue: 'Theatre B',
      category: 'theatre',
      dateTime: futureIso,
      ticketPrice: 40
    }
  },
  {
    id: 'bk-3',
    userId: 'usr-1',
    eventId: 'evt-3',
    tickets: 1,
    totalPrice: 30,
    bookedAt: new Date().toISOString(),
    status: 'confirmed',
    event: {
      id: 'evt-3',
      eventCode: 'WRK-303',
      name: 'Started Workshop',
      venue: 'Room C',
      category: 'workshop',
      dateTime: pastIso,
      ticketPrice: 30
    }
  }
];

describe('MyBookingsPage', () => {
  it('displays bookings and enables Cancel only for confirmed future bookings', async () => {
    const user = userEvent.setup();
    const onCancelBooking = vi.fn().mockResolvedValue(undefined);

    render(
      <MyBookingsPage
        bookings={bookings}
        loading={false}
        onCancelBooking={onCancelBooking}
      />
    );

    expect(screen.getByText('Upcoming Concert')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Play')).toBeInTheDocument();
    expect(screen.getByText('Started Workshop')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    expect(onCancelBooking).toHaveBeenCalledWith('bk-1');
  });
});
