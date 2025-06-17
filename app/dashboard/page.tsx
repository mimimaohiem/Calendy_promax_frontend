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
    <div className="min-h-screen bg-transparent">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
    <div className="space-y-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
              <h1 className="text-3xl font-bold text-white">Dashboard</h1>
              <p className="mt-2 text-base text-white">
            Welcome back! Here's an overview of your scheduling activity.
          </p>
        </div>
            <Link
              href="/dashboard/event-types/new"
              className="btn btn-primary px-4 py-2 text-sm"
            >
              <svg className="-ml-1 mr-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Create New Event Type
            </Link>
      </div>

          {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Event Types Card */}
            <div className="main-glass overflow-hidden shadow-sm rounded-lg border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="p-6">
            <div className="flex items-center">
                  <div className="flex-shrink-0 bg-gradient-to-br from-[#A259FF]/20 to-[#F266C1]/20 rounded-lg p-3">
                    <svg className="h-6 w-6 text-[#A259FF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                      <dt className="text-sm font-medium text-gray-700 truncate">Event Types</dt>
                  <dd>
                        <div className="text-2xl font-semibold text-gray-900">{eventTypes.length}</div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
              <div className="bg-white/50 px-6 py-3">
            <div className="text-sm">
                  <Link href="/dashboard/event-types" className="font-medium text-[#A259FF] hover:text-[#F266C1] transition-colors duration-200">
                    View all event types
              </Link>
            </div>
          </div>
        </div>

            {/* Total Bookings Card */}
            <div className="main-glass overflow-hidden shadow-sm rounded-lg border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="p-6">
            <div className="flex items-center">
                  <div className="flex-shrink-0 bg-gradient-to-br from-green-500/20 to-lime-500/20 rounded-lg p-3">
                    <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                      <dt className="text-sm font-medium text-gray-700 truncate">Total Bookings</dt>
                  <dd>
                        <div className="text-2xl font-semibold text-gray-900">{bookings.length}</div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
              <div className="bg-white/50 px-6 py-3">
            <div className="text-sm">
                  <Link href="/dashboard/bookings" className="font-medium text-[#A259FF] hover:text-[#F266C1] transition-colors duration-200">
                View all bookings
            </Link>
            </div>
          </div>
        </div>

        {/* Upcoming Bookings Card */}
            <div className="main-glass overflow-hidden shadow-sm rounded-lg border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="p-6">
            <div className="flex items-center">
                  <div className="flex-shrink-0 bg-gradient-to-br from-purple-500/20 to-fuchsia-500/20 rounded-lg p-3">
                    <svg className="h-6 w-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                      <dt className="text-sm font-medium text-gray-700 truncate">Upcoming Bookings</dt>
                  <dd>
                        <div className="text-2xl font-semibold text-gray-900">
                      {bookings.filter(booking => new Date(booking.selected_date) > new Date()).length}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
              <div className="bg-white/50 px-6 py-3">
            <div className="text-sm">
                  <Link href="/dashboard/bookings" className="font-medium text-[#A259FF] hover:text-[#F266C1] transition-colors duration-200">
                View upcoming bookings
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Bookings */}
          <div className="main-glass shadow-sm rounded-lg border border-gray-100">
            <div className="px-6 py-5 border-b border-gray-100/50">
              <h3 className="text-lg font-semibold text-gray-900">Recent Bookings</h3>
              <p className="mt-1 text-sm text-gray-500">Your most recent scheduling activity.</p>
        </div>
            <div className="px-6 py-5">
          {bookings.length === 0 ? (
            <div className="text-center py-12">
                  <div className="mx-auto h-12 w-12 text-gray-400">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
                  </div>
                  <h3 className="mt-4 text-lg font-medium text-gray-900">No bookings yet</h3>
                  <p className="mt-2 text-sm text-gray-500">
                Get started by creating an event type and sharing your link.
              </p>
              <div className="mt-6">
                <Link
                      href="/dashboard/event-types/new"
                      className="btn btn-primary px-4 py-2 text-sm"
                >
                      <svg className="-ml-1 mr-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                      Create Your First Event Type
                </Link>
              </div>
            </div>
          ) : (
            <div className="flow-root">
                  <ul className="-my-5 divide-y divide-gray-100">
              {bookings.slice(0, 5).map((booking) => (
                      <li key={booking.id} className="py-5">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#A259FF] to-[#F266C1] flex items-center justify-center text-white font-medium text-lg shadow-md">
                          {booking.booker_name.charAt(0).toUpperCase()}
                    </div>
                  </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {booking.booker_name}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          {booking.booker_email}
                        </p>
                      </div>
                      <div className="flex-shrink-0 text-sm text-gray-500">
                    {new Date(booking.selected_date).toLocaleDateString()} at{' '}
                    {new Date(`2000-01-01T${booking.selected_time}`).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true
                    })}
                  </div>
                </div>
                  </li>
              ))}
              </ul>
            </div>
          )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 