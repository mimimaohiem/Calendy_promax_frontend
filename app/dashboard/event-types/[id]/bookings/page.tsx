'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { eventTypeApi, bookingApi, checkInApi } from '@/lib/api';
import { EventType, Booking } from '@/types/api';
import { Button, Card, CardHeader, CardTitle, CardContent } from '@/components/common';
import { Loading } from '@/components/common';
import { cn } from '@/utils/cn';

export default function EventTypeBookingsPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [eventType, setEventType] = useState<EventType | null>(null);
  const [error, setError] = useState('');
  const [selectedBookings, setSelectedBookings] = useState<number[]>([]);
  const [isBulkCheckInProcessing, setIsBulkCheckInProcessing] = useState(false);
  const [isBulkPaymentProcessing, setIsBulkPaymentProcessing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [params.id, user]);

  // Client-side filtering with debouncing for better UX
  useEffect(() => {
    // Clear existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    // If no search term, show all bookings
    if (!searchTerm.trim()) {
      setFilteredBookings(bookings);
      return;
    }

    // Debounce search - wait 500ms after user stops typing
    const timeout = setTimeout(() => {
      const filtered = bookings.filter(booking => {
        const normalizedSearch = searchTerm.toLowerCase().trim();
        const normalizedPhone = normalizedSearch.replace(/[^0-9]/g, ''); // Remove non-numeric chars
        
        return (
          booking.booker_email.toLowerCase().includes(normalizedSearch) ||
          booking.booker_name.toLowerCase().includes(normalizedSearch) ||
          booking.booker_phone.includes(normalizedSearch) ||
          (normalizedPhone.length >= 7 && booking.booker_phone.replace(/[^0-9]/g, '').includes(normalizedPhone))
        );
      });
      
      setFilteredBookings(filtered);
    }, 500);

    setSearchTimeout(timeout);

    // Cleanup function
    return () => {
      if (timeout) {
        clearTimeout(timeout);
      }
    };
  }, [searchTerm, bookings]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
    };
  }, [searchTimeout]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      
      // Load event type details
      const eventTypeRes = await eventTypeApi.getOne(Number(params.id));
      if (eventTypeRes.status === 'success' && eventTypeRes.data) {
        setEventType(eventTypeRes.data);
        
        // Load all bookings for this event type (no search filter)
        const bookingsRes = await bookingApi.getByEventType(Number(params.id));
        if (bookingsRes.status === 'success' && bookingsRes.data) {
          setBookings(bookingsRes.data);
          setFilteredBookings(bookingsRes.data);
        } else {
          setError('Failed to load bookings');
        }
      } else {
        setError('Event type not found');
      }
    } catch (error) {
      setError('Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectBooking = (bookingId: number) => {
    setSelectedBookings(prev => 
      prev.includes(bookingId) 
        ? prev.filter(id => id !== bookingId)
        : [...prev, bookingId]
    );
  };

  const handleSelectAll = () => {
    const eligibleBookings = bookings.filter(booking => 
      (!booking.is_checked_in && booking.status !== 'cancelled') ||
      (booking.status === 'pending' && eventType?.is_paid && booking.payment_status === 'pending')
    );
    
    if (selectedBookings.length === eligibleBookings.length) {
      setSelectedBookings([]);
    } else {
      setSelectedBookings(eligibleBookings.map(b => b.id));
    }
  };

  const handleSearch = (searchTerm: string) => {
    setSearchTerm(searchTerm);
  };

  const handleOpenCheckInUrl = async (booking: Booking) => {
    try {
      const response = await bookingApi.getCheckInUrl(booking.id);
      if (response.status === 'success' && response.data) {
        window.location.href = response.data.checkin_url;
      }
    } catch (err) {
      
    }
  };

  const handleBulkCheckIn = async () => {
    if (selectedBookings.length === 0) return;
    
    try {
      setIsBulkCheckInProcessing(true);
      
      const response = await checkInApi.bulkCheckIn(selectedBookings.map(id => id.toString()));
      
      if (response.status === 'success') {
        // Update bookings based on results
        const updatedBookings = bookings.map(booking => {
          const result = response.data.results.find((r: any) => parseInt(r.booking_id) === booking.id);
          if (result && result.status === 'success') {
            return {
              ...booking,
              is_checked_in: true,
              status: booking.status === 'confirmed' ? 'completed' as const : booking.status
            };
          }
          return booking;
        });
        
        setBookings(updatedBookings);
        
        // Re-apply filtering to updated bookings
        const filtered = updatedBookings.filter(booking => {
          const searchLower = searchTerm.toLowerCase();
          return (
            booking.booker_name.toLowerCase().includes(searchLower) ||
            booking.booker_email.toLowerCase().includes(searchLower) ||
            booking.booker_phone?.toLowerCase().includes(searchLower) ||
            booking.selected_date?.includes(searchLower) ||
            booking.selected_time?.toLowerCase().includes(searchLower)
          );
        });
        setFilteredBookings(filtered);
        setSelectedBookings([]);
        
        // Show success message
        alert(`Check-in completed successfully for ${response.data.summary.success} booking(s)`);
      } else {
        alert('Failed to complete check-in. Please try again.');
      }
    } catch (error: any) {
      console.error('Bulk check-in error:', error);
      alert('An error occurred while completing check-in. Please try again.');
    } finally {
      setIsBulkCheckInProcessing(false);
    }
  };

  const handleBulkConfirmPayment = async () => {
    if (selectedBookings.length === 0) return;
    
    try {
      setIsBulkPaymentProcessing(true);
      
      const response = await checkInApi.bulkConfirmPayment(selectedBookings.map(id => id.toString()));
      
      if (response.status === 'success') {
        // Update bookings based on results
        const updatedBookings = bookings.map(booking => {
          const result = response.data.results.find((r: any) => parseInt(r.booking_id) === booking.id);
          if (result && result.status === 'success') {
            
            // Check if backend updated status to completed
            if (result.message && result.message.includes('completed')) {
              return {
                ...booking,
                status: 'completed' as const,
                payment_status: 'paid' as const
              };
            }
            
            // Otherwise, use the original logic
            const newStatus = booking.is_checked_in ? 'completed' as const : 'confirmed' as const;
            console.log(`Updating booking ${booking.id}: is_checked_in=${booking.is_checked_in}, new_status=${newStatus}`);
            return {
              ...booking,
              status: newStatus,
              payment_status: 'paid' as const
            };
          }
          return booking;
        });
        
        setBookings(updatedBookings);
        
        // Re-apply filtering to updated bookings
        const filtered = updatedBookings.filter(booking => {
          const searchLower = searchTerm.toLowerCase();
          return (
            booking.booker_name.toLowerCase().includes(searchLower) ||
            booking.booker_email.toLowerCase().includes(searchLower) ||
            booking.booker_phone?.toLowerCase().includes(searchLower) ||
            booking.selected_date?.includes(searchLower) ||
            booking.selected_time?.toLowerCase().includes(searchLower)
          );
        });
        setFilteredBookings(filtered);
        setSelectedBookings([]);
        
        // Show success message
        console.log(`Payment confirmed successfully for ${response.data.summary.success} booking(s)`);
      } else {
        console.log('Failed to confirm payment. Please try again.');
      }
    } catch (error: any) {
      console.error('Bulk confirm payment error:', error);
    } finally {
      setIsBulkPaymentProcessing(false);
    }
  };

  const getStatusBadge = (status: string, paymentStatus: string) => {
    const isPaid = eventType?.is_paid;
    
    if (status === 'completed') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          Completed
        </span>
      );
    }
    
    if (status === 'confirmed') {
      if (isPaid && paymentStatus === 'paid') {
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            Paid
          </span>
        );
      }
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
          Confirmed
        </span>
      );
    }
    
    if (status === 'pending') {
      if (isPaid && paymentStatus === 'pending') {
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
            </svg>
            Waiting for Confirmation
          </span>
        );
      }
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
          </svg>
          Waiting for Confirmation
        </span>
      );
    }
    
    if (status === 'cancelled') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          Cancelled
        </span>
      );
    }
    
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
        {status}
      </span>
    );
  };

  const formatDateTime = (date: string, time: string) => {
    const dateObj = new Date(date);
    const formattedDate = dateObj.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    const formattedTime = `${hour12}:${minutes} ${ampm}`;
    
    return `${formattedDate} at ${formattedTime}`;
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
      <div className="rounded-lg bg-red-50 p-4 border border-red-200">
        <div className="text-sm text-red-700">{error}</div>
        <Button 
          onClick={() => router.push('/dashboard/event-types')}
          className="mt-4 btn btn-secondary"
        >
          Back to Events
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Button 
            onClick={() => router.push('/dashboard/event-types')}
            variant="secondary"
            className="mb-4 btn btn-secondary"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
            </svg>
            Back to Events
          </Button>
          <h1 className="text-3xl font-bold text-black">Bookings</h1>
          <p className="mt-2 text-base text-gray-600">
            {eventType?.name} - {filteredBookings.length} booking{filteredBookings.length !== 1 ? 's' : ''}
            {searchTerm && bookings.length !== filteredBookings.length && (
              <span className="text-gray-500"> (found {filteredBookings.length} in {bookings.length})</span>
            )}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <div>
            <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-2">
              Search booking
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  id="search"
                  type="text"
                  placeholder="Search email, phone or name..."
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="w-full px-4 py-2 pl-10 pr-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
              </div>
              {searchTerm && (
                <Button
                  onClick={() => handleSearch('')}
                  variant="secondary"
                  className="btn btn-secondary btn-sm whitespace-nowrap"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Operations Bar */}
      {filteredBookings.length > 0 && (
        <Card className="mb-4">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedBookings.length > 0}
                    onChange={handleSelectAll}
                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    Select All ({selectedBookings.length} selected)
                  </span>
                </label>
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  onClick={handleBulkCheckIn}
                  disabled={selectedBookings.length === 0 || isBulkCheckInProcessing || isBulkPaymentProcessing}
                  className="btn btn-primary btn-sm bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isBulkCheckInProcessing ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Check-in ({selectedBookings.length})
                    </>
                  )}
                </Button>
                
                <Button
                  onClick={handleBulkConfirmPayment}
                  disabled={selectedBookings.length === 0 || isBulkCheckInProcessing || isBulkPaymentProcessing}
                  className="btn btn-primary btn-sm bg-green-600 hover:bg-green-700 text-white"
                >
                  {isBulkPaymentProcessing ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                      </svg>
                      Confirm Payment ({selectedBookings.length})
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}


      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <div className="mx-auto w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-4">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {searchTerm ? 'No bookings found' : 'No bookings yet'}
            </h3>
            <p className="text-base text-gray-600">
              {searchTerm 
                ? `No bookings found matching "${searchTerm}"`
                : 'This event doesn\'t have any bookings yet.'
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <Card key={booking.id} className="hover:shadow-md transition-shadow duration-200">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    {/* Checkbox for bulk selection */}
                    <input
                      type="checkbox"
                      checked={selectedBookings.includes(booking.id)}
                      onChange={() => handleSelectBooking(booking.id)}
                      className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 mt-1"
                    />
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-lg text-gray-900">
                            {booking.booker_name}
                          </span>
                        {getStatusBadge(booking.status, booking.payment_status)}
                        {booking.is_checked_in ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Checked In
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
                            </svg>
                            Not Checked In
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                      <div>
                        <span className="font-medium">Email:</span> {booking.booker_email}
                      </div>
                      <div>
                        <span className="font-medium">Phone:</span> {booking.booker_phone}
                      </div>
                      <div>
                        <span className="font-medium">Date & Time:</span> {formatDateTime(booking.selected_date, booking.selected_time)}
                      </div>
                      <div>
                        <span className="font-medium">Booked:</span> {new Date(booking.created_at).toLocaleDateString('vi-VN')}
                      </div>
                    </div>

                    {booking.meet_link && (
                      <div className="mt-3">
                        <span className="font-medium text-sm text-gray-700">Meeting Link:</span>
                        <a 
                          href={booking.meet_link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="ml-2 text-sm text-blue-600 hover:text-blue-800 underline"
                        >
                          Join Meeting
                        </a>
                      </div>
                    )}

                    </div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex flex-col gap-2 ml-4">
                    <Button
                      onClick={() => handleOpenCheckInUrl(booking)}
                      variant="secondary"
                      className="btn btn-secondary btn-sm"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                      Check-in
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
