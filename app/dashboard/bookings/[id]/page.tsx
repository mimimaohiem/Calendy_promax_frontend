'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { bookingApi, eventTypeApi } from '@/lib/api';
import { Booking, EventType } from '@/types/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Loading, Button } from '@/components/common';
import { formatDate, formatTime } from '@/utils/date';
import { cn } from '@/utils/cn';
import Link from 'next/link';

export default function BookingDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [eventType, setEventType] = useState<EventType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadBooking();
  }, [params.id]);

  const loadBooking = async () => {
    try {
      const bRes = await bookingApi.getOne(Number(params.id));
      if (bRes.status === 'success' && bRes.data) {
        const booking = bRes.data;
        setBooking(booking);

        const etRes = await eventTypeApi.getOne(booking.event_type_id);
        if (etRes.status === 'success' && etRes.data) {
          setEventType(etRes.data);
        } else {
          console.error('Failed to load event type:', etRes.message);
        }
      } else {
        console.error('Failed to load booking:', bRes.message);
      }
    } catch (error) {
      console.error('Failed to load booking:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus: 'confirmed' | 'cancelled' | 'rescheduled' ) => {
    if (!booking) return;

    setIsUpdating(true);
    setError('');

    try {
      const response = await bookingApi.update(booking.id, { status: newStatus });
      if (response.status === 'success' && response.data) {
        setBooking(response.data);
      } else {
        setError(response.message || 'Failed to update booking status');
      }
    } catch (error) {
      console.error('Failed to update booking:', error);
      setError('An error occurred while updating the booking');
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loading size="lg" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="max-w-xl mx-auto py-10">
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">Booking not found</h3>
              <p className="mt-1 text-sm text-gray-500">
                The booking you're looking for doesn't exist or has been removed.
              </p>
              <div className="mt-6">
                <Button
                  onClick={() => router.push('/dashboard/bookings')}
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Back to Bookings
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Booking Details</h1>
        <p className="mt-1 text-sm text-gray-500">
          View and manage booking information
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-md bg-red-50 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg
                className="h-5 w-5 text-red-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">{error}</h3>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6">
      <Card>
        <CardHeader>
            <CardTitle>{eventType?.name}</CardTitle>
          <CardDescription>
              {formatDate(new Date(booking.selected_date))} at {formatTime(booking.selected_time)}
          </CardDescription>
        </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-medium text-gray-500">Booker</h3>
                <p className="mt-1 text-sm text-gray-900">{booking.booker_name}</p>
                <p className="text-sm text-gray-500">{booking.booker_email}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">Status</h3>
                <p className="mt-1">
                  <span
                    className={cn(
                      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                      {
                        'bg-green-100 text-green-800': booking.status === 'confirmed',
                        'bg-red-100 text-red-800': booking.status === 'cancelled',
                        'bg-yellow-100 text-yellow-800': booking.status === 'rescheduled',
                        'bg-blue-100 text-blue-800': booking.status === 'completed',
                      }
                    )}
                  >
                    {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                  </span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-medium text-gray-500">Location</h3>
                <p className="mt-1 text-sm text-gray-900">
                  {eventType?.location === 'google_meet' ? 'Google Meet' : eventType?.location_details}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">Duration</h3>
                <p className="mt-1 text-sm text-gray-900">{eventType?.duration} minutes</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-medium text-gray-500">Date</h3>
                <p className="mt-1 text-sm text-gray-900">
                  {formatDate(new Date(booking.selected_date))}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500">Time</h3>
                <p className="mt-1 text-sm text-gray-900">{formatTime(booking.selected_time)}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-200">
              <Link
                href={`/dashboard/event-types/${eventType?.id}`}
                className="text-sm text-blue-600 hover:text-blue-500"
              >
                View Event Type Details →
            </Link>
          </div>
        </CardContent>
      </Card>

        <Card>
          <CardHeader>
            <CardTitle>Actions</CardTitle>
            <CardDescription>
              Update the status of this booking
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              {booking.status !== 'confirmed' && (
                <Button
                  onClick={() => handleStatusUpdate('confirmed')}
                  isLoading={isUpdating}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                >
                  Confirm Booking
                </Button>
              )}
              {booking.status !== 'cancelled' && (
                <Button
                  onClick={() => handleStatusUpdate('cancelled')}
                  isLoading={isUpdating}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                >
                  Cancel Booking
                </Button>
              )}
              {booking.status !== 'rescheduled' && (
                <Button
                  onClick={() => handleStatusUpdate('rescheduled')}
                  isLoading={isUpdating}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500"
                >
                  Reschedule
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 flex justify-end">
        <Button
          onClick={() => router.push('/dashboard/bookings')}
          className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          Back to Bookings
        </Button>
      </div>
    </div>
  );
} 