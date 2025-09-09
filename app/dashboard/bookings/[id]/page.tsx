'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { bookingApi, ratingApi } from '@/lib/api';
import { Booking } from '@/types/api';
import { Loading } from '@/components/common';
import { Button } from '@/components/common';
import Link from 'next/link';
import { StarIcon } from '@heroicons/react/24/solid';
import { StarIcon as StarOutlineIcon } from '@heroicons/react/24/outline';

interface Rating {
  id: number;
  booking_id: number;
  host_id: number;
  booker_id: number;
  rating: number;
  comment?: string;
  created_at: string;
  booker: {
    id: number;
    name: string;
    email: string;
  };
}

export default function BookingDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState<Rating | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || "http://localhost";
  useEffect(() => {
    loadBookingDetails();
  }, []);

  const loadBookingDetails = async () => {
    try {
      setIsLoading(true);
      const [bookingRes, ratingRes] = await Promise.all([
        bookingApi.getOne(parseInt(params.id as string)),
        ratingApi.getHostRatings(params.id as string)
      ]);

      if (bookingRes.status === 'success' && bookingRes.data) {
        setBooking(bookingRes.data);
      } else {
        setError('Failed to load booking details');
      }

      if (ratingRes.status === 'success' && ratingRes.data) {
        // Find the rating for this specific booking
        const bookingRating = ratingRes.data.ratings?.find((r: any) => r.booking_id === parseInt(params.id as string));
        if (bookingRating) {
          setRating(bookingRating);
        }
      }
    } catch (error: any) {
      console.error('Error loading booking details:', error);
      const errorMessage = error.response?.data?.message || 'Failed to load booking details';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!booking || !confirm('Are you sure you want to delete this booking?')) return;

    try {
      await bookingApi.delete(booking.id);
      router.push('/dashboard/bookings');
    } catch (error) {
      console.error('Failed to delete booking:', error);
      setError('Failed to delete booking');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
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
      <div className="text-center py-8">
        <div className="text-red-500 text-xl mb-4">{error}</div>
        <Button
          onClick={() => router.push('/dashboard/bookings')}
          className="btn btn-primary"
        >
          Back to Bookings
        </Button>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-500 text-xl mb-4">Booking not found</div>
        <Button
          onClick={() => router.push('/dashboard/bookings')}
          className="btn btn-primary"
        >
          Back to Bookings
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-4">
            <Button
              onClick={() => router.push('/dashboard/bookings')}
              className="btn btn-primary"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back
            </Button>
            <h1 className="text-3xl font-bold text-black">Booking Details</h1>
          </div>
          <p className="mt-2 text-base text-black">
            View detailed information about this booking
          </p>
        </div>
        <div className="flex space-x-3">
          <Button
            onClick={handleDelete}
            className="btn btn-secondary text-black"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete Booking
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Booking Information */}
        <div className="space-y-6">
          {/* Event Type Info */}
          <div className="main-glass shadow-sm rounded-lg border border-gray-100 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Event Information</h2>
            <div className="space-y-4">
              {booking.event_type?.banner && (
                <img
                  src={`${apiUrl}/assets/uploads/event-types/${booking.event_type.banner}`}
                  alt={booking.event_type.name}
                  className="w-full h-48 object-cover rounded-lg"
                />
              )}
              <div>
                <h3 className="text-lg font-medium text-gray-900">
                  {booking.event_type?.title || booking.event_type?.name || 'Unknown Event'}
                </h3>
                {booking.event_type?.description && (
                  <p className="text-gray-600 mt-1">{booking.event_type.description}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Type:</span>
                  <span className="ml-2 font-medium">
                    {booking.event_type?.type === 'one_on_one' ? 'One-on-One' : 'Group'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Duration:</span>
                  <span className="ml-2 font-medium">{booking.event_type?.duration} minutes</span>
                </div>
                <div>
                  <span className="text-gray-500">Location:</span>
                  <span className="ml-2 font-medium">
                    {booking.event_type?.location === 'google_meet' ? 'Google Meet' : 'Offline'}
                  </span>
                </div>
                {booking.event_type?.location_details && (
                  <div className="col-span-2">
                    <span className="text-gray-500">Location Details:</span>
                    <span className="ml-2 font-medium">{booking.event_type.location_details}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Booker Information */}
          <div className="main-glass shadow-sm rounded-lg border border-gray-100 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Booker Information</h2>
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="h-16 w-16 rounded-full bg-gradient-to-br from-[#669999] to-[#00223E] flex items-center justify-center text-white font-bold text-xl shadow-lg">
                  {booking.booker_name.charAt(0).toUpperCase()}
                </div>
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-medium text-gray-900">{booking.booker_name}</h3>
                <div className="flex items-center space-x-2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <p className="text-gray-600">{booking.booker_email}</p>
                </div>
                {booking.booker_phone && (
                  <div className="flex items-center space-x-2">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    <p className="text-gray-600">{booking.booker_phone}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Booking Details & Rating */}
        <div className="space-y-6">
          {/* Booking Details */}
          <div className="main-glass shadow-sm rounded-lg border border-gray-100 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Booking Details</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Date:</span>
                <span className="font-medium">{formatDate(booking.selected_date)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Time:</span>
                <span className="font-medium">{formatTime(booking.selected_time)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Status:</span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  booking.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                  booking.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                  booking.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                </span>
              </div>
              {booking.meet_link && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Meeting Link:</span>
                  <a
                    href={booking.meet_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Join Meeting
                  </a>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Created:</span>
                <span className="font-medium">
                  {new Date(booking.created_at).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Rating Information */}
          <div className="main-glass shadow-sm rounded-lg border border-gray-100 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Rating & Feedback</h2>
            {rating ? (
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <span key={i}>
                        {i < rating.rating ? (
                          <StarIcon className="h-6 w-6 text-yellow-400" />
                        ) : (
                          <StarOutlineIcon className="h-6 w-6 text-gray-300" />
                        )}
                      </span>
                    ))}
                  </div>
                  <span className="text-lg font-semibold text-gray-900">
                    {rating.rating}/5
                  </span>
                </div>
                {rating.comment && (
                  <div>
                    <p className="text-gray-600 italic">"{rating.comment}"</p>
                  </div>
                )}
                <div className="text-sm text-gray-500">
                  Rated on {new Date(rating.created_at).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Rating Yet</h3>
                <p className="text-gray-500">
                  This booking hasn't been rated yet.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 