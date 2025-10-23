'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { eventTypeApi, availabilityApi } from '@/lib/api';
import { EventType } from '@/types/api';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/common';
import { Loading } from '@/components/common';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import GoogleLinkPopup from '@/components/dashboard/GoogleLinkPopup';

export default function EventTypesPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFinishingId, setIsFinishingId] = useState<number | null>(null);
  const [showGooglePopup, setShowGooglePopup] = useState(false);
  const [showActivateModal, setShowActivateModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventType | null>(null);
  const [activateEndDate, setActivateEndDate] = useState('');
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
      
      if (res.status === 'success' && res.data) {
        // Backend already filters the events by creator and status, just set them directly
        setEventTypes(res.data);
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

  const handleFinish = async (id: number) => {
    if (isFinishingId) return;
    setIsFinishingId(id);
    
    // Find event name for notification
    const eventToFinish = eventTypes.find(et => et.id === id);
    const eventName = eventToFinish?.name || 'Event';
    
    try {
      const res = await eventTypeApi.finish(id);
      if ((res as any)?.status === 'success') {
        // Fast feedback: cập nhật lạc quan trạng thái event thành Finished, giữ nguyên recurring_type
        setEventTypes(prev => prev.map(et => et.id === id ? { ...et, status: false } as EventType : et));
          toast.success(`${eventName} finished successfully!`, {
          duration: 5000,
          position: 'top-right'
        });
        // Reload nền (không chặn UI) để đồng bộ dữ liệu nhưng không làm tăng độ trễ tương tác
        loadEventTypes();
      } else {
        toast.error(`Unable to finish ${eventName}`, {
          duration: 4000,
          position: 'top-right'
        });
      }
    } catch (e: any) {
      toast.error(`An error occurred while finishing ${eventName}`, {
        duration: 4000,
        position: 'top-right'
      });
    } finally {
      setIsFinishingId(null);
    }
  };

  const handleActivateEvent = (eventType: EventType) => {
    setSelectedEvent(eventType);
    let defaultEndDate = new Date();
    
    if (eventType.recurring_end_date) {
      const eventDate = new Date(eventType.recurring_end_date);
      defaultEndDate = new Date(eventDate);
      defaultEndDate.setMonth(defaultEndDate.getMonth() + 1);
    } else {
      defaultEndDate.setMonth(defaultEndDate.getMonth() + 1);
    }
    
    setActivateEndDate(defaultEndDate.toISOString().split('T')[0]);
    setShowActivateModal(true);
  };

  const handleConfirmActivate = async () => {
    if (!selectedEvent || !activateEndDate) return;
    
    try {
      const data = new FormData();
      data.append('name', selectedEvent.name);
      data.append('duration', String(selectedEvent.duration));
      data.append('location', selectedEvent.location);
      data.append('type', selectedEvent.type);
      if (selectedEvent.location_details) data.append('location_details', selectedEvent.location_details);
      if (selectedEvent.description) data.append('description', selectedEvent.description);
      if (selectedEvent.max_participants) data.append('max_participants', String(selectedEvent.max_participants));
      if (selectedEvent.scheduled_time) data.append('scheduled_time', selectedEvent.scheduled_time);
      if (selectedEvent.recurring_type) data.append('recurring_type', selectedEvent.recurring_type);
      data.append('recurring_end_date', activateEndDate);
      data.append('status', '1');
      data.append('_method', 'PUT');

      const res = await eventTypeApi.update(selectedEvent.id, data as any);
      if ((res as any)?.status !== 'success') {
        toast.error(`Failed to activate ${selectedEvent.name}`, {
          duration: 4000,
          position: 'top-right'
        });
        return;
      }

      setEventTypes(prev => prev.map(et => et.id === selectedEvent.id 
        ? { ...et, status: true, recurring_end_date: activateEndDate } as EventType 
        : et
      ));

      setShowActivateModal(false);
      setSelectedEvent(null);
      setActivateEndDate('');
      toast.success(`${selectedEvent.name} activated successfully!`, {
        duration: 4000,
        position: 'top-right'
      });
      // Đồng bộ nền nếu cần
      loadEventTypes();
    } catch (e: any) {
      toast.error(`An error occurred while activating ${selectedEvent.name}`, {
        duration: 4000,
        position: 'top-right'
      });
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
                  <Card key={eventType.id} className={`main-glass group hover:shadow-lg transition-shadow duration-200 ${eventType.status === false ? 'opacity-90' : ''}`}>
                    <CardHeader>
                      <CardTitle className="text-xl font-semibold text-gray-900 group-hover:text-[#00223E] transition-colors duration-200 flex items-center gap-2">
                        <span>{eventType.name}</span>
                        {eventType.status == true && (
                          <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">Active</span>
                        )}
                        {eventType.status == false && (
                          <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">Finished</span>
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
                          {/* Action buttons row */}
                          <div className="flex flex-wrap gap-2 items-center justify-between">
                            <div className="flex gap-2">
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
                            
                            {/* Status actions */}
                            <div className="flex gap-2">
                              {/* Active button for inactive recurring events */}
                              {(Boolean(eventType.recurring_type) && eventType.recurring_type !== 'none' || Boolean(eventType.recurring_end_date)) && !eventType.status && (
                                <Button
                                  onClick={() => handleActivateEvent(eventType)}
                                  className="btn btn-primary text-sm px-3 py-1"
                                >
                                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M19 10a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                  Activate
                                </Button>
                              )}
                              
                              {/* Finish button for active events */}
                              {!!eventType.status && (
                                <Button
                                  onClick={() => handleFinish(eventType.id)}
                                  className="bg-red-600 hover:bg-red-700 text-white font-semibold text-sm px-4 py-2 rounded-md shadow-md transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                  disabled={isFinishingId === eventType.id}
                                >
                                  {isFinishingId === eventType.id ? 'Finishing...' : 'Finish'}
                                </Button>
                              )}
                            </div>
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
      {showActivateModal && selectedEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Activate Event</h3>
            <p className="text-gray-600 mb-4">
              You are about to activate "{selectedEvent.name}". Please set the end date for this recurring event.
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Recurring End Date</label>
              <input
                type="date"
                value={activateEndDate}
                onChange={(e) => setActivateEndDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                required
              />
              <p className="text-xs text-gray-500 mt-1">This event will run {selectedEvent.recurring_type === 'weekly' ? 'weekly' : 'monthly'} until this date.</p>
            </div>
            <div className="flex gap-3 justify-end">
              <Button
                onClick={() => {
                  setShowActivateModal(false);
                  setSelectedEvent(null);
                  setActivateEndDate('');
                }}
              className="px-5 py-2 rounded-md border border-gray-300 bg-white text-gray-800 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-1"
              >
                Cancel
              </Button>
              <Button onClick={handleConfirmActivate} className="btn btn-primary" disabled={!activateEndDate}>
                Activate Event
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}