'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { eventTypeApi, availabilityApi } from '@/lib/api';
import { EventType } from '@/types/api';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/common';
import { Loading } from '@/components/common';
import { Comic_Neue } from 'next/font/google';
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
        // If user is not loaded yet, show all event types
        if (!user) {
          setEventTypes(res.data);
          return;
        }
        
        // Filter event types by creator_id if user is loaded
        const types = res.data.filter((et) => et.creator_id === user.id);
        console.log('Filtered event types:', types);
        setEventTypes(types);
      } else {
        console.error('Failed to load event types:', res.message);
        setError(res.message || 'Failed to load event types');
      }
    } catch (error) {
      console.error('Failed to load event types:', error);
      setError('An error occurred while loading event types');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateClick = async () => {
    if (!user?.auth_providers?.some(provider => provider.provider === 'google')) {
      setShowGooglePopup(true);
      return;
    }

    try {
      // Check if user has set up availability
      const response = await availabilityApi.get();
      
      if (!response.data) {
        // If no availability is set up, redirect to availability page
        router.push('/dashboard/availability');
        return;
      }

      // If availability is set up, proceed to create event type
      router.push('/dashboard/event-types/new');
    } catch (error) {
      console.error('Failed to check availability:', error);
      setError('Failed to check availability. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Event Types</h1>
          <p className="mt-1 text-sm text-gray-500">
            Create and manage your event types
          </p>
        </div>
        <Button onClick={handleCreateClick}>
          Create New Event Type
        </Button>
      </div>
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <Loading size="lg" />
        </div>
      ) : error ? (
        <div className="text-red-500 text-center py-8">{error}</div>
      ) : (
        <div>
          {eventTypes.length === 0 ? (
            <div className="text-gray-500 text-center py-8">No event types found. Click "Create New Event Type" to add one.</div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {eventTypes.map((eventType) => (
                <Card key={eventType.id}>
                  <CardHeader>
                    <CardTitle>{eventType.name}</CardTitle>
                    <CardDescription>
                      {eventType.duration} minutes • {eventType.location} • {eventType.type === 'one_on_one' ? 'One-on-One' : 'Group'}
                      {eventType.type === 'group' && eventType.max_participants && ` (Max ${eventType.max_participants} participants)`}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-500">
                          {eventType.description || 'No description'}
                        </span>
                        <Button
                          variant="secondary"
                          onClick={() => router.push(`/dashboard/event-types/${eventType.id}`)}
                        >
                          Edit
                        </Button>
                      </div>
                      <div className="text-xs text-primary-700 mt-2">
                        Booking link:{' '}
                        <a
                          href={`/book/${eventType.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline hover:text-primary-900"
                        >
                          {window.location.origin}/book/{eventType.slug}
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
  );
} 