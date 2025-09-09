'use client';

import { useState, useEffect } from 'react';
import { eventTypeApi, bookingApi, authApi, ratingApi } from '@/lib/api';
import { EventType, Booking, User } from '@/types/api';
import { Loading } from '@/components/common';
import Link from 'next/link';

export default function DashboardPage() {
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [averageRating, setAverageRating] = useState<number | null>(null);
  const [totalRatings, setTotalRatings] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || "http://localhost";

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [eventTypesRes, bookingsRes, userRes] = await Promise.all([
        eventTypeApi.getAll(),
        bookingApi.getAll(),
        authApi.getUser()
      ]);

      if (eventTypesRes.status === 'success' && eventTypesRes.data) {
        setEventTypes(eventTypesRes.data);
      }

      if (bookingsRes.status === 'success' && bookingsRes.data) {
        setBookings(bookingsRes.data);
      }

      if (userRes.status === 'success' && userRes.data) {
        setUser(userRes.data);
        // Fetch ratings for the current user
        try {
          const ratingsRes = await ratingApi.getHostRatings(userRes.data.id.toString());
          if (ratingsRes.status === 'success' && ratingsRes.data) {
            setAverageRating(ratingsRes.data.average_rating);
            setTotalRatings(ratingsRes.data.total_ratings);
          }
        } catch (ratingError) {
          console.error('Failed to load ratings:', ratingError);
          // Don't set error for ratings as it's optional
        }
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
      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 28px;
          width: 28px;
          border-radius: 50%;
          background-color: transparent;
          background-image: var(--thumb-url);
          background-repeat: no-repeat;
          background-position: center;
          background-size: contain;
          cursor: default;
          border: none;
          box-shadow: none;
        }
        .slider::-moz-range-thumb {
          height: 28px;
          width: 28px;
          border-radius: 50%;
          background-color: transparent;
          background-image: var(--thumb-url);
          background-repeat: no-repeat;
          background-position: center;
          background-size: contain;
          cursor: default;
          border: none;
          box-shadow: none;
        }
      `}</style>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="space-y-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
            <div>
              <h1 className="text-3xl font-bold text-black">Dashboard</h1>
              <p className="mt-2 text-base text-gray-600">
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
              Create Activitive
            </Link>
          </div>

          {/* User Profile Section */}
          {user && (
            <div className="main-glass shadow-sm rounded-lg border border-gray-100">
              <div className="p-6">
                <div className="flex flex-col items-center text-center space-y-4 sm:flex-row sm:items-center sm:text-left sm:space-y-0 sm:space-x-6">
                  {/* Avatar */}
                  <div className="flex-shrink-0">
                    {user.avatar ? (
                      <img
                        src={`${apiUrl}/assets/uploads/users/avatars/${user?.avatar || 'default-avatar.jpg'}`}
                        alt={user.name}
                        className="h-20 w-20 rounded-full object-cover border-4 border-white/20 shadow-lg"
                      />
                    ) : (
                      <div className="h-20 w-20 rounded-full bg-gradient-to-br from-[#669999] to-[#00223E] flex items-center justify-center text-white font-bold text-2xl shadow-lg">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>

                  {/* User Info */}
                  <div className="flex-1 min-w-0">
                    <h2 className="text-xl font-semibold text-gray-900 mb-1">{user.name}</h2>
                    {user.jobs && (
                      <p className="text-base text-gray-600 mb-3">{user.jobs}</p>
                    )}
                    <p className="text-sm text-gray-500">{user.email}</p>
                  </div>

                  {/* Rating Section */}
                  <div className="flex-shrink-0 sm:text-right w-full sm:w-auto">
                    {averageRating !== null ? (
                      <div className="w-1/2 sm:w-40 mx-auto sm:ml-auto">
                        <div className="mb-2">
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={averageRating}
                            readOnly
                            className="slider w-full h-2 bg-gray-200 rounded-lg appearance-none"
                            style={{
                              background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${averageRating}%, #e5e7eb ${averageRating}%, #e5e7eb 100%)`,
                              // @ts-ignore custom CSS var for thumb image
                              ['--thumb-url' as any]: (() => {
                                const getEmojiForRating = (value: number) => {
                                  const nearest = Math.min(100, Math.max(0, Math.round(value / 10) * 10));
                                  const map: Record<number, string> = { 0:'💀',10:'😫',20:'😣',30:'😞',40:'😕',50:'😐',60:'🙂',70:'😊',80:'😀',90:'😍',100:'🤩' };
                                  return map[nearest] ?? '😐';
                                };
                                const emoji = getEmojiForRating(averageRating);
                                const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28'><rect width='28' height='28' rx='14' fill='white'/><text x='50%' y='56%' font-size='18' text-anchor='middle' dominant-baseline='middle'>${emoji}</text><rect x='0.5' y='0.5' width='27' height='27' rx='13.5' fill='none' stroke='%23228be6' stroke-width='1'/></svg>`;
                                const encoded = encodeURIComponent(svg);
                                return `url("data:image/svg+xml;utf8,${encoded}")`;
                              })(),
                            }}
                            aria-label="Average rating"
                          />
                        </div>
                        <div className="flex items-center justify-between text-sm text-gray-600">
                          <span className="font-medium">{averageRating.toFixed(0)}/100</span>
                          <span className="text-gray-500">{totalRatings} {totalRatings === 1 ? 'rating' : 'ratings'}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center sm:text-right">
                        <p className="text-sm text-gray-500">No ratings yet</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Activitives Card */}
            <div className="main-glass overflow-hidden shadow-sm rounded-lg border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-gradient-to-br from-[#669999]/20 to-[#00223E]/20 rounded-lg p-3">
                    <svg className="h-6 w-6 text-[#669999]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-700 truncate">Activitives</dt>
                      <dd>
                        <div className="text-2xl font-semibold text-gray-900">{eventTypes.length}</div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
              <div className="bg-white/50 px-6 py-3">
                <div className="text-sm">
                  <Link href="/dashboard/event-types" className="font-medium text-[#669999] hover:text-[#00223E] transition-colors duration-200 text-base">
                    View all Activitives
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
                  <Link href="/dashboard/bookings" className="font-medium text-[#669999] hover:text-[#00223E] transition-colors duration-200 text-base">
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
                  <Link href="/dashboard/bookings" className="font-medium text-[#669999] hover:text-[#00223E] transition-colors duration-200 text-base">
                    View upcoming bookings
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Bookings */}
          <div className="main-glass shadow-sm rounded-lg border border-gray-100">
            <div className="px-6 py-5 border-b border-gray-100/50">
              <h3 className="text-lg font-semibold text-gray-900">Upcoming Bookings</h3>
              <p className="mt-1 text-base text-gray-600">Your confirmed upcoming appointments.</p>
            </div>
            <div className="px-6 py-5">
              {(() => {
                const futureConfirmedBookings = bookings.filter(booking => {
                  const bookingDate = new Date(booking.selected_date);
                  const now = new Date();
                  const isFuture = bookingDate > now;
                  const isConfirmed = booking.status === 'confirmed';
                  return isFuture && isConfirmed;
                });

                if (futureConfirmedBookings.length === 0) {
                  return (
                    <div className="text-center py-12">
                      <div className="mx-auto h-12 w-12 text-gray-400">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <h3 className="mt-4 text-lg font-semibold text-gray-900">No upcoming bookings</h3>
                      <p className="mt-2 text-base text-gray-600">
                        You don't have any confirmed upcoming appointments.
                      </p>
                      <div className="mt-6">
                        <Link
                          href="/dashboard/event-types/new"
                          className="btn btn-primary px-4 py-2 text-base"
                        >
                          <svg className="-ml-1 mr-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                          Create Your First Activitive
                        </Link>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="flow-root">
                    <ul className="-my-5 divide-y divide-gray-100">
                      {futureConfirmedBookings.slice(0, 5).map((booking) => (
                        <li key={booking.id} className="py-5">
                          <div className="flex items-center space-x-4">
                            <div className="flex-shrink-0">
                              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#669999] to-[#00223E] flex items-center justify-center text-white font-medium text-lg shadow-md">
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
                              {booking.booker_phone && (
                                <p className="text-sm text-gray-500 truncate">
                                  {booking.booker_phone}
                                </p>
                              )}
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
                );
              })()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 