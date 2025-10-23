'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { bookingApi, checkInApi } from '@/lib/api';
import { Booking } from '@/types/api';
import { Button } from '@/components/common';
import { Loading } from '@/components/common';
import { useAuth } from '@/contexts/AuthContext';

interface QRData {
  booking_id: number;
  email: string;
  name: string;
  checkin_url: string;
}

export default function CheckInPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const isAuthenticated = !!user; // Derived from user state
  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [qrData, setQrData] = useState<QRData | null>(null);

  const { bookingId: token } = params; // Rename to token for clarity

  useEffect(() => {
    if (!authLoading) {
      loadBooking();
    }
  }, [token, searchParams, authLoading, isAuthenticated, user]);

  const loadBooking = async () => {
    try {
      setIsLoading(true);
      setError('');

      // 🔒 BẮT BUỘC: Phải login
      if (!authLoading && !isAuthenticated) {
        // Redirect to login with returnUrl
        const currentUrl = window.location.pathname + window.location.search;
        router.push(`/login?returnUrl=${encodeURIComponent(currentUrl)}`);
        return;
      }

      const response = await bookingApi.getByCheckinToken(token as string);
      if (response.status === 'success' && response.data) {
        const bookingData = response.data;

        // 🔒 BẢO MẬT: Verify user hiện tại là HOST
        if (bookingData.creator_id !== user?.id) {
          setError('Unauthorized. Only the event host can check-in guests.');
          setIsLoading(false);
          return;
        }

        setBooking(bookingData);
      } else {
        setError('Booking not found');
      }
    } catch (error) {
      console.error('Error loading booking:', error);
      setError('An error occurred while loading booking information');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckIn = async () => {
    setIsCheckingIn(true);
    setError('');
    setSuccess('');

    try {
      const response = await checkInApi.checkInByToken(token as string);

      if (response.status === 'success') {
        setSuccess('Check-in successful! Welcome to the event.');

        setTimeout(() => {
          const redirectUrl = response.data?.redirect_url;
          window.location.href = redirectUrl;
        }, 2000);
      } else {
        setError(response.message || 'Check-in failed. Please try again.');
      }

    } catch (error: any) {
      console.error('Check-in error:', error);
      setError(error.response?.data?.message || 'Check-in failed. Please try again.');
    } finally {
      setIsCheckingIn(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <Loading size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Error</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <Button
              onClick={() => router.push('/')}
              className="btn btn-primary"
            >
              Go Home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Check-in Successful!</h2>
            <p className="text-gray-600 mb-6">{success}</p>
            <p className="text-sm text-gray-500">Redirecting to bookings page...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Event Check-in</h1>
            {booking ? (
              <p className="text-gray-600">Check-in for: {booking.booker_name} ({booking.booker_email})</p>
            ) : (
              <p className="text-gray-600">Loading booking information...</p>
            )}
          </div>

          {/* Booking Info Card */}
          {booking && (
            <div className="bg-white rounded-2xl shadow-xl p-6 mb-8">
              <div className="flex items-center space-x-4 mb-4">
                {booking.event_type?.banner && (
                  <img 
                    src={`${process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '')}/assets/uploads/event-types/${booking.event_type.banner}`}
                    alt={booking.event_type?.name || 'Event'}
                    className="w-16 h-16 rounded-lg object-cover"
                  />
                )}
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">{booking.event_type?.name || 'Event'}</h2>
                  <p className="text-gray-600">{booking.event_type?.description || ''}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                <div className="flex items-center space-x-2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-gray-600">{booking.event_type?.duration || 0} minutes</span>
                </div>
                <div className="flex items-center space-x-2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span className="text-gray-600">
                    {booking.event_type?.location === 'offline' 
                      ? (booking.event_type?.location_details || 'Offline Location') 
                      : booking.event_type?.location?.replace('_', ' ') || 'Unknown'
                    }
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="text-gray-600">{new Date(booking.selected_date).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-gray-600">{booking.selected_time}</span>
                </div>
              </div>

              {/* Booking Details */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-medium text-gray-900 mb-2">Booking Details</h3>
                <div className="space-y-1 text-sm">
                  <div><span className="font-medium">Name:</span> {booking.booker_name}</div>
                  <div><span className="font-medium">Email:</span> {booking.booker_email}</div>
                  <div><span className="font-medium">Status:</span> 
                    <span className={`ml-1 px-2 py-1 rounded-full text-xs ${
                      booking.status === 'completed' ? 'bg-green-100 text-green-800' :
                      booking.status === 'confirmed' ? 'bg-blue-100 text-blue-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {booking.status}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Check-in Confirmation */}
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center">
              {booking ? (
                <>
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">✅ Ready to Check-in</h3>
                  <p className="text-gray-600 mb-6">
                    Check-in <strong>{booking.booker_name}</strong> for this event.
                  </p>
                </>
              ) : (
                <>
                  <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">⚠️ Loading...</h3>
                  <p className="text-gray-600 mb-6">
                    Loading booking information...
                  </p>
                </>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md mb-6">
                  {error}
                </div>
              )}

              <Button
                onClick={handleCheckIn}
                isLoading={isCheckingIn}
                disabled={!booking}
                className={`w-full btn ${booking ? 'btn-primary' : 'btn-secondary opacity-50 cursor-not-allowed'}`}
              >
                {isCheckingIn ? 'Checking in...' : booking ? 'Confirm Check-in' : 'Loading...'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}