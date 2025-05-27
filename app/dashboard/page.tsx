'use client';

import { useState, useEffect } from 'react';
import { eventTypeApi, bookingApi } from '@/lib/api';
import { EventType, Booking } from '@/types/api';
import { Loading } from '@/components/common';
import Link from 'next/link';

export default function DashboardPage() {
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [eventTypesRes, bookingsRes] = await Promise.all([
        eventTypeApi.getAll(),
        bookingApi.getAll()
      ]);

      if (eventTypesRes.status === 'success' && eventTypesRes.data) {
        setEventTypes(eventTypesRes.data);
      }

      if (bookingsRes.status === 'success' && bookingsRes.data) {
        setBookings(bookingsRes.data);
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      setError('Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loading size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-500 text-center py-8">{error}</div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-8">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Event Types Card */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Event Types</h2>
            <Link 
              href="/dashboard/event-types/new" 
              className="text-blue-600 hover:text-blue-800"
            >
              Create New
            </Link>
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {eventTypes.length}
          </div>
          <div className="text-sm text-gray-500 mt-2">
            {eventTypes.length === 0 
              ? 'No event types created yet'
              : `${eventTypes.length} event type${eventTypes.length === 1 ? '' : 's'} created`}
          </div>
        </div>

        {/* Bookings Card */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Bookings</h2>
            <Link 
              href="/dashboard/bookings" 
              className="text-blue-600 hover:text-blue-800"
            >
              View All
            </Link>
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {bookings.length}
          </div>
          <div className="text-sm text-gray-500 mt-2">
            {bookings.length === 0 
              ? 'No bookings yet'
              : `${bookings.length} booking${bookings.length === 1 ? '' : 's'} received`}
          </div>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold">Recent Bookings</h2>
        </div>
        <div className="p-6">
          {bookings.length === 0 ? (
            <div className="text-gray-500 text-center py-4">
              No bookings yet. Create an event type and share your link to get bookings.
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.slice(0, 5).map((booking) => (
                <div key={booking.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <div className="font-medium">{booking.event_type?.name || 'N/A'}</div>
                    <div className="text-sm text-gray-500">
                      {booking.booker_name} ({booking.booker_email})
                    </div>
                  </div>
                  <div className="text-sm text-gray-500">
                    {new Date(booking.selected_date).toLocaleDateString()} at{' '}
                    {new Date(`2000-01-01T${booking.selected_time}`).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 