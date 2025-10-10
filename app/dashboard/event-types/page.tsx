'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { eventTypeApi, availabilityApi } from '@/lib/api';
import { EventType } from '@/types/api';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/common';
import { Loading } from '@/components/common';
import { useRouter } from 'next/navigation';
import GoogleLinkPopup from '@/components/dashboard/GoogleLinkPopup';

export default function EventTypesPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showGooglePopup, setShowGooglePopup] = useState(false);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      loadEventTypes();
    }
  }, []);

  const loadEventTypes = async () => {
    try {
      const res = await eventTypeApi.getAll();
      console.log('API Response:', res);
      
      if (res.status === 'success' && res.data) {
        if (!user) {
          setEventTypes(res.data);
          return;
        }
        
        const types = res.data.filter((et) => et.creator_id === user.id);
        console.log('Filtered Liblink:', types);
        setEventTypes(types);
      } else {
        console.error('Failed to load Liblink:', res.message);
        setError(res.message || 'Failed to load Liblink');
      }
    } catch (error) {
      console.error('Failed to load Liblink:', error);
      setError('An error occurred while loading Liblink');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateClick = async () => {
    try {
      const response = await availabilityApi.get();
      
      if (!response.data) {
        router.push('/dashboard/availability');
        return;
      }

      router.push('/dashboard/event-types/new');
    } catch (error) {
      console.error('Failed to check availability:', error);
      router.push('/dashboard/availability');
      setError('Failed to check availability. Please try again.');
    }
  };


  return (
    <>
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-black">Events</h1>
          <p className="mt-2 text-base text-gray-600">
            Create and manage your booking links
          </p>
        </div>
        <Button 
          onClick={handleCreateClick}
          className="btn btn-primary px-6 py-3"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
          </svg>
          Create
        </Button>
      </div>

      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <Loading size="lg" />
        </div>
      ) : error ? (
        <div className="rounded-lg bg-red-50 p-4 border border-red-200">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      ) : (
        <div>
          {eventTypes.length === 0 ? (
            <div className="main-glass text-center py-12 rounded-lg shadow-sm border border-gray-100">
              <div className="mx-auto w-24 h-24 bg-gradient-to-br from-[#669999]/20 to-[#00223E]/20 rounded-full flex items-center justify-center mb-4">
                <svg className="w-12 h-12 text-[#669999]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No event yet</h3>
              <p className="text-base text-gray-600 mb-6">Create your first Event to start accepting bookings</p>
              <Button 
                onClick={handleCreateClick}
                className="btn btn-primary"
              >
                Create
              </Button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {eventTypes.map((eventType) => (
                <Card key={eventType.id} className="main-glass group hover:shadow-lg transition-shadow duration-200">
                  <CardHeader>
                    <CardTitle className="text-xl font-semibold text-gray-900 group-hover:text-[#00223E] transition-colors duration-200">
                      {eventType.name}
                      
                      {eventType.status == true && (
                        <span className="text-sm text-gray-600"> (Active)</span>
                      )}
                      {eventType.status == false && (
                        <span className="text-sm text-gray-600"> (Inactive)</span>
                      )}
                    </CardTitle>
                    <CardDescription className="mt-2">
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>{eventType.duration} minutes</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 mt-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>{eventType.location}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 mt-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        <span>
                          {eventType.type === 'one_on_one' ? 'One-on-One' : 'Group'}
                          {eventType.type === 'group' && eventType.max_participants && ` (Max ${eventType.max_participants})`}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 mt-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                        </svg>
                        <span className={eventType.is_paid ? 'text-green-600 font-medium' : 'text-gray-600'}>
                          {eventType.is_paid ? (
                            <>
                              {eventType.price} {eventType.currency}
                            </>
                          ) : (
                            'Free'
                          )}
                        </span>
                      </div>
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col gap-4">
                      <p className="text-sm text-gray-500">
                        {eventType.description 
                          ? eventType.description.substring(0, 100) + 
                            (eventType.description.length > 100 ? '...' : '')
                          : 'No description provided'
                        }
                      </p>
                      <div className="flex flex-col gap-3 pt-2">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="secondary"
                            onClick={() => router.push(`/dashboard/event-types/${eventType.id}/bookings`)}
                            className="btn btn-secondary flex-shrink-0"
                          >
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                            </svg>
                            Bookings
                          </Button>
                          <Button
                            variant="secondary"
                            onClick={() => router.push(`/dashboard/event-types/${eventType.id}`)}
                            className="btn btn-secondary flex-shrink-0"
                          >
                            Edit
                          </Button>
                        </div>
                        <a
                          href={`/event/${eventType.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-[#669999] hover:text-[#00223E] transition-colors duration-200 flex items-center"
                        >
                          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                          View booking page
                        </a>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {showGooglePopup && (
        <GoogleLinkPopup
          onClose={() => setShowGooglePopup(false)}
          onSuccess={() => {
            setShowGooglePopup(false);
            router.push('/dashboard/event-types/new');
          }}
        />
      )}

    </div>
    </>
  );
} 