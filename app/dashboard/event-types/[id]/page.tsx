'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { eventTypeApi, availabilityApi } from '@/lib/api';
import { EventType } from '@/types/api';
import { Button, Input, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/common';
import { Loading } from '@/components/common';
import { cn } from '@/utils/cn';
import { Textarea } from '@/components/common';
import { Select } from '@/components/common';
import { DateTimePicker } from '@/components/common';
import GoogleLinkPopup from '@/components/dashboard/GoogleLinkPopup';

interface EventTypeFormData {
  name: string;
  duration: string;
  location: 'google_meet' | 'offline';
  location_details: string;
  description: string;
  days: number[];
  startTime: string;
  endTime: string;
  type: 'one_on_one' | 'group';
  max_participants: number;
  scheduled_time: string | null;
}

const daysOfWeek = [
  { label: 'Sun', value: 0 },
  { label: 'Mon', value: 1 },
  { label: 'Tue', value: 2 },
  { label: 'Wed', value: 3 },
  { label: 'Thu', value: 4 },
  { label: 'Fri', value: 5 },
  { label: 'Sat', value: 6 },
];

export default function EventTypePage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [showGooglePopup, setShowGooglePopup] = useState(false);
  const [availability, setAvailability] = useState<{
    weekly: Array<{
      day: number;
      available: boolean;
      ranges: Array<{ start: string; end: string }>;
    }>;
    date_specific: Array<{
      date: string;
      available: boolean;
      ranges: Array<{ start: string; end: string }>;
    }>;
    holidays: Array<{
      date: string;
      name: string;
    }>;
    timezone: string;
  } | null>(null);
  const [eventType, setEventType] = useState<EventType | null>(null);
  const [formData, setFormData] = useState<EventTypeFormData>({
    name: '',
    duration: '30',
    location: 'google_meet',
    location_details: '',
    description: '',
    days: [],
    startTime: '',
    endTime: '',
    type: 'one_on_one',
    max_participants: 2,
    scheduled_time: null,
  });
  const isFirstRender = useRef(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const isNew = params.id === 'new';

  // Add debug effect for user data
  useEffect(() => {
    console.log('Auth state:', { user, authLoading });
  }, [user, authLoading]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      console.log('Initial load - User:', user);
      Promise.all([loadEventType(), loadAvailability()]);
    }
  }, [params.id]);

  // Add effect to handle auth loading state
  useEffect(() => {
    if (!authLoading && !user) {
      console.log('No user found after auth loading');
      router.push('/login');
    }
  }, [authLoading, user, router]);

  const loadAvailability = async () => {
    try {
      const response = await availabilityApi.get();
      if (response.status === 'success' && response.data) {
        // Transform the data to match our state structure
        const transformedData = {
          ...response.data,
          date_specific: response.data.date_specific.map((ds: any) => ({
            ...ds,
            available: ds.ranges.length > 0
          })),
          holidays: response.data.holidays.map((date: string) => ({
            date,
            name: 'Holiday'
          }))
        };
        setAvailability(transformedData);
        // Set initial form data based on availability
        const availableDays = response.data.weekly
          .filter(day => day.available)
          .map(day => day.day);
        
        if (availableDays.length > 0) {
          const firstAvailableDay = response.data.weekly.find(day => day.available);
          if (firstAvailableDay && firstAvailableDay.ranges.length > 0) {
            setFormData(prev => ({
              ...prev,
              days: availableDays,
              startTime: firstAvailableDay.ranges[0].start,
              endTime: firstAvailableDay.ranges[0].end,
            }));
          }
        }
      } else {
        console.error('Failed to fetch availability:', response.message);
      }
    } catch (error) {
      console.error('Failed to load availability:', error);
    }
  };

  const loadEventType = async () => {
    if (isNew) {
      setIsLoading(false);
      return;
    }

    try {
      const eventTypeRes = await eventTypeApi.getOne(Number(params.id));
      if (eventTypeRes.status === 'success' && eventTypeRes.data) {
        const eventType = eventTypeRes.data;
        setEventType(eventType);
        setFormData({
          name: eventType.name,
          duration: eventType.duration.toString(),
          location: eventType.location,
          location_details: eventType.location_details || '',
          description: eventType.description || '',
          type: eventType.type,
          max_participants: eventType.max_participants || 2,
          scheduled_time: eventType.scheduled_time || null,
          days: [],
          startTime: '',
          endTime: '',
        });
      } else {
        console.error('Failed to fetch event type:', eventTypeRes.message);
        setError('Failed to load event type');
      }
    } catch (error) {
      console.error('Failed to load event type:', error);
      setError('Failed to load event type');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDayToggle = (day: number) => {
    setFormData((prev) => ({
      ...prev,
      days: prev.days.includes(day)
        ? prev.days.filter((d) => d !== day)
        : [...prev.days, day],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSaving(true);

    // Check Google link requirement for Google Meet
    if (formData.location === 'google_meet' && !user?.auth_providers?.some(provider => provider.provider === 'google')) {
      setError('You must link your Google account to use Google Meet location');
      setIsSaving(false);
      setShowGooglePopup(true);
      return;
    }

    // Validate scheduled time for group meetings
    if (formData.type === 'group' && formData.scheduled_time) {
      const scheduledDate = new Date(formData.scheduled_time);
      const now = new Date();
      
      // Add 15 minutes grace period
      const gracePeriod = new Date(now.getTime() + 15 * 60000);
      
      if (scheduledDate < gracePeriod) {
        setError('Meeting time must be at least 15 minutes in the future');
        setIsSaving(false);
        return;
      }
    }

    try {
      const eventTypeData = {
        name: formData.name,
        duration: parseInt(formData.duration),
        location: formData.location,
        location_details: formData.location_details,
        description: formData.description,
        slug: formData.name.toLowerCase().replace(/\s+/g, '-'),
        type: formData.type,
        max_participants: formData.type === 'group' ? formData.max_participants : undefined,
        scheduled_time: formData.type === 'group' ? formData.scheduled_time : null,
        availability_rules: {
          weekly: daysOfWeek.map(day => ({
            day: day.value,
            available: formData.days.includes(day.value),
            ranges: formData.days.includes(day.value) ? [{ start: formData.startTime, end: formData.endTime }] : []
          })),
          date_specific: (availability?.date_specific || []).map(ds => ({
            ...ds,
            available: ds.ranges.length > 0
          })),
          holidays: availability?.holidays || [],
          timezone: availability?.timezone || 'Asia/Bangkok'
        }
      };

      if (isNew) {
        const created = await eventTypeApi.create(eventTypeData);
        if (created.status === 'success') {
          router.push('/dashboard/event-types');
        } else {
          console.error('Failed to create event type:', created.message);
          setError(created.message || 'Failed to create event type');
          if (created.message?.includes('Google account')) {
            setShowGooglePopup(true);
          }
        }
      } else {
        const updated = await eventTypeApi.update(Number(params.id), eventTypeData);
        if (updated.status === 'success') {
          router.push('/dashboard/event-types');
        } else {
          console.error('Failed to update event type:', updated.message);
          setError(updated.message || 'Failed to update event type');
          if (updated.message?.includes('Google account')) {
            setShowGooglePopup(true);
          }
        }
      }
    } catch (error: any) {
      console.error('Failed to save event type:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to save event type';
      setError(errorMessage);
      if (errorMessage.includes('Google account')) {
        setShowGooglePopup(true);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // Apply character limits
    if (name === 'name' && value.length > 100) return;
    if (name === 'description' && value.length > 255) return;
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value as 'google_meet' | 'offline';
    if (value === 'google_meet' && !user?.auth_providers?.some(provider => provider.provider === 'google')) {
      setShowGooglePopup(true);
      return;
    }
    setFormData(prev => ({
      ...prev,
      location: value
    }));
  };

  const isDayAvailable = (day: number, dayOfWeek: number, date: Date) => {
    if (!availability) return false;
    
    // Format date to YYYY-MM-DD in the event timezone
    const formatter = new Intl.DateTimeFormat('en-CA', { 
      year: 'numeric', 
      month: '2-digit', 
      day: '2-digit',
      timeZone: availability.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone
    });
    const dateString = formatter.format(date);

    // Check if it's a holiday - return false if it is
    if (availability.holidays.some(holiday => holiday.date === dateString)) {
      return false;
    }

    // Check if there's a date-specific override
    const dateSpecific = availability.date_specific.find(d => d.date === dateString);
    if (dateSpecific) return dateSpecific.available;

    // Check weekly availability
    const weeklyDay = availability.weekly.find(w => w.day === dayOfWeek);
    return weeklyDay?.available || false;
  };

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentMonth);
    const firstDayOfMonth = getFirstDayOfMonth(currentMonth);
    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`empty-${i}`} className="w-8 h-8"></div>);
    }

    // Add cells for each day of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
      const dayOfWeek = date.getDay();
      const isAvailable = isDayAvailable(day, dayOfWeek, date);
      const isSelected = selectedDate && 
        selectedDate.getDate() === day && 
        selectedDate.getMonth() === currentMonth.getMonth() && 
        selectedDate.getFullYear() === currentMonth.getFullYear();

      days.push(
        <button
          key={day}
          type="button"
          onClick={() => isAvailable && handleDateSelect(date)}
          className={cn(
            'px-2 py-1 rounded-full transition-colors',
            isAvailable
              ? 'bg-blue-100 text-blue-700 hover:bg-blue-200 cursor-pointer'
              : 'text-gray-400 cursor-not-allowed',
            isSelected && 'bg-blue-600 text-white hover:bg-blue-700'
          )}
          disabled={!isAvailable}
        >
          {day}
        </button>
      );
    }

    return days;
  };

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loading size="lg" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Header */}
      <div className="flex items-center justify-between px-8 py-4 border-b bg-white sticky top-0 z-10">
        <div className="flex items-center gap-2 min-w-0"> {/* Thêm min-w-0 để kích hoạt text overflow */}
          <span className="w-3 h-3 rounded-full bg-purple-500 mr-2 flex-shrink-0" /> {/* Thêm flex-shrink-0 */}
          <h2 className="text-lg font-semibold break-words overflow-hidden whitespace-normal"> {/* Thêm whitespace-normal */}
            {formData.name || 'New Meeting'}
          </h2>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0"> {/* Thêm flex-shrink-0 */}
          <Button
            type="submit"
            form="event-type-form"
            isLoading={isSaving}
          >
            Save changes
          </Button>
        </div>
      </div>

      {/* Main content: two columns */}
      <div className="flex-1 flex flex-col md:flex-row gap-8 px-8 py-8 max-w-7xl mx-auto w-full">
        {/* Left: Preview */}
        <div className="w-full md:w-2/3 lg:w-3/5">
          <div className="bg-white rounded-lg shadow p-0 md:p-0 border">
            <div className="bg-blue-900 text-white text-sm px-4 py-2 rounded-t-lg">
              This is a preview. To book an event, share the link with your invitees.
            </div>
            <div className="flex flex-col md:flex-row">
              {/* Event Info */}
              <div className="flex-1 p-6 border-r border-gray-100 overflow-hidden">
                <div className="mb-4">
                  <div className="text-gray-700 font-medium">{user?.name || 'Loading...'}</div>
                  <div className="text-2xl font-bold mt-1 break-words">{formData.name || 'New Meeting'}</div>
                  <div className="flex items-center gap-2 text-gray-500 mt-2">
                    <span>🕒 {formData.duration} min</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-500 mt-1">
                    <span>{formData.location === 'google_meet' ? 'Google Meet' : 'Offline'}</span>
                  </div>
                  {formData.description && (
                    <div className="mt-4 text-gray-600 break-words whitespace-pre-wrap max-h-24 overflow-y-auto">
                      {formData.description}
                    </div>
                  )}
                </div>
              </div>
              {/* Calendar Mockup */}
              <div className="flex-1 p-6">
                <div className="text-center font-medium mb-2">Select a Date & Time</div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-700 font-semibold">
                      {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={handlePrevMonth}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        &lt;
                      </button>
                      <button
                        onClick={handleNextMonth}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        &gt;
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-xs text-gray-500 mb-2">
                    {daysOfWeek.map(day => (
                      <span key={day.value}>{day.label}</span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-sm">
                    {renderCalendar()}
                  </div>
                  <div className="mt-4 text-xs text-gray-500 text-center">
                    Available days are highlighted in blue
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Form */}
        <div className="w-full md:w-1/3 lg:w-2/5">
          <form id="event-type-form" onSubmit={handleSubmit} className="space-y-6">
            {/* Event Type */}
            <Card>
              <CardHeader>
                <CardTitle>Event Type</CardTitle>
                <CardDescription>Choose the type and name of your meeting</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Type Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type
                  </label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant={formData.type === 'one_on_one' ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => setFormData(prev => ({ ...prev, type: 'one_on_one' }))}
                    >
                      One-on-One
                    </Button>
                    <Button
                      type="button"
                      variant={formData.type === 'group' ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => setFormData(prev => ({ ...prev, type: 'group' }))}
                    >
                      Group
                    </Button>
                  </div>
                  {formData.type === 'group' && (
                    <div className="mt-4 space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Maximum Participants
                        </label>
                        <Input
                          type="number"
                          name="max_participants"
                          value={formData.max_participants}
                          onChange={handleInputChange}
                          min="2"
                          required
                          className="mt-1"
                          placeholder="Enter maximum number of participants"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Meeting Date & Time
                        </label>
                        <DateTimePicker
                          name="scheduled_time"
                          value={formData.scheduled_time}
                          onChange={(value) => setFormData(prev => ({ ...prev, scheduled_time: value }))}
                          required
                          className="mt-1"
                        />
                        <p className="mt-1 text-sm text-gray-500">
                          Select the date and time for your group meeting
                        </p>
                        {formData.scheduled_time && (
                          <div className="mt-2 p-2 bg-gray-50 rounded-md">
                            <p className="text-sm text-gray-700">
                              <span className="font-medium">Current scheduled time:</span>{' '}
                              {(() => {
                                const [date, time] = formData.scheduled_time.split('T');
                                const [year, month, day] = date.split('-'); // Tách YYYY, MM, DD
                                const formattedDate = `${month}/${day}/${year}`;
                                const [hours, minutes] = time.split(':');
                                const hour = parseInt(hours);
                                const ampm = hour >= 12 ? 'PM' : 'AM';
                                const hour12 = hour % 12 || 12;
                                return `${formattedDate} ${hour12}:${minutes} ${ampm}`;
                              })()}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Event Name */}
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                    Event Name
                    <span className="text-xs text-gray-500 ml-1">
                      ({100 - formData.name.length} characters remaining)
                    </span>
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    maxLength={100}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    required
                  />
                </div>

                {/* Event description  */}
                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                    Description
                    <span className="text-xs text-gray-500 ml-1">
                      ({255 - formData.description.length} characters remaining)
                    </span>
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    maxLength={255}
                    rows={3}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Duration */}
            <Card>
              <CardHeader>
                <CardTitle>Duration</CardTitle>
              </CardHeader>
              <CardContent>
                <div>
                  <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
                  <select
                    id="duration"
                    name="duration"
                    value={formData.duration}
                    onChange={handleInputChange}
                    required
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>60 minutes</option>
                  </select>
                </div>
              </CardContent>
            </Card>

            {/* Location */}
            <Card>
              <CardHeader>
                <CardTitle>Location</CardTitle>
                <CardDescription>Choose where the meeting will take place</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2 mb-4">
                  <Button
                    type="button"
                    variant={formData.location === 'google_meet' ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setFormData(prev => ({ ...prev, location: 'google_meet' }))}
                  >
                    Google Meet
                  </Button>
                  <Button
                    type="button"
                    variant={formData.location === 'offline' ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setFormData(prev => ({ ...prev, location: 'offline' }))}
                  >
                    Offline
                  </Button>
                </div>
                {formData.location === 'offline' && (
                  <>
                    <Input
                      label="Location Details"
                      name="location_details"
                      value={formData.location_details}
                      onChange={handleInputChange}
                      required
                      placeholder="Enter the physical address or meeting location details"
                    />
                  </>
                )}
              </CardContent>
            </Card>

            {/* Availability - Only show for one-on-one meetings */}
            {formData.type === 'one_on_one' && (
              <Card>
                <CardHeader>
                  <CardTitle>Availability</CardTitle>
                </CardHeader>
                <CardContent>
                  {availability ? (
                    <div className="space-y-4">
                      {/* Weekly Hours Summary */}
                      <div>
                        <h3 className="text-md font-semibold mb-2">Weekly Availability</h3>
                        {availability.weekly.map(day => (
                          <div key={day.day} className="flex items-center gap-2">
                            <span className="w-16 font-medium">{daysOfWeek.find(d => d.value === day.day)?.label}</span>
                            {day.available ? (
                              <div className="flex flex-wrap gap-1">
                                {day.ranges.map((range, idx) => (
                                  <span key={idx} className="text-sm text-gray-700">{range.start} - {range.end}</span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-sm text-gray-500">Unavailable</span>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Date-Specific Hours */}
                      {availability.date_specific.length > 0 && (
                        <div>
                          <h3 className="text-md font-semibold mt-4 mb-2">Date-Specific Overrides</h3>
                          {availability.date_specific.map((dateEntry, idx) => (
                            <div key={idx} className="mb-2">
                              <span className="font-medium text-sm">{dateEntry.date}: </span>
                              <div className="inline-flex flex-wrap gap-1">
                                {dateEntry.ranges.map((range, rangeIdx) => (
                                  <span key={rangeIdx} className="text-sm text-gray-700">{range.start} - {range.end}</span>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Holidays */}
                      {availability.holidays.length > 0 && (
                        <div>
                          <h3 className="text-md font-semibold mt-4 mb-2">Holidays</h3>
                          <div className="flex flex-wrap gap-2">
                            {availability.holidays.map((holiday, idx) => (
                              <span key={idx} className="text-sm text-gray-700">{holiday.date}</span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Timezone */}
                      <div className="mt-4 text-xs text-gray-500">
                        All times shown in <span className="font-medium">{availability.timezone || 'Loading...'}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-gray-500 text-center py-4">Loading availability...</div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Host */}
            <Card>
              <CardHeader>
                <CardTitle>Host</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gray-200 text-gray-700 font-bold">
                    {user?.name?.[0] || 'T'}
                  </span>
                  <span>{user?.name}</span>
                </div>
              </CardContent>
            </Card>

            {/* Save button for mobile */}
            <div>
              <Button type="submit" isLoading={isSaving} className="w-full">
                Save changes
              </Button>
            </div>
          </form>
        </div>
      </div>

      {showGooglePopup && (
        <GoogleLinkPopup
          onClose={() => setShowGooglePopup(false)}
          onSuccess={() => {
            setShowGooglePopup(false);
          }}
        />
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{error}</span>
          {error.includes('Google account') && (
            <button
              onClick={() => setShowGooglePopup(true)}
              className="mt-2 text-sm text-red-600 hover:text-red-800 underline pl-2" /* Thêm padding-left */
            >
              Link Google Account Now
            </button>
          )}
        </div>
      )}
    </div>
  );
} 