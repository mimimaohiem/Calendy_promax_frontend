'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { eventTypeApi, bookingApi } from '@/lib/api';
import { EventType, Booking } from '@/types/api';
import { Button, Input } from '@/components/common';
import { Loading } from '@/components/common';
import { cn } from '@/utils/cn';

const daysOfWeek = [
  { label: 'Mon', value: 1 },
  { label: 'Tue', value: 2 },
  { label: 'Wed', value: 3 },
  { label: 'Thu', value: 4 },
  { label: 'Fri', value: 5 },
  { label: 'Sat', value: 6 },
  { label: 'Sun', value: 0 },
];

interface BookingFormData {
  booker_name: string;
  booker_email: string;
  selected_date: string;
  selected_time: string;
  custom_start_time: string;
}

interface TimeSlot {
  start: string;
  end: string;
  isAvailable: boolean;
}

interface AvailabilityRule {
  start: string;
  end: string;
}

const LoadingTimeSlot = () => (
  <div className="animate-pulse">
    <div className="h-10 bg-gray-200 rounded-md"></div>
  </div>
);

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  type: 'success' | 'error';
}

const Modal = ({ isOpen, onClose, title, message, type }: ModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className={cn(
          "text-xl font-semibold mb-4",
          type === 'success' ? 'text-green-600' : 'text-red-600'
        )}>
          {title}
        </div>
        <div className="text-gray-600 mb-6">{message}</div>
        <div className="flex justify-end">
          <Button
            variant={type === 'success' ? 'primary' : 'secondary'}
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};

export default function OneToOneBookingPage() {
  const params = useParams();
  const router = useRouter();
  const [eventType, setEventType] = useState<EventType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [isCustomTime, setIsCustomTime] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [availableTimeSlots, setAvailableTimeSlots] = useState<TimeSlot[]>([]);
  const loadingRef = useRef(false);
  const isFirstRender = useRef(true);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || "http://localhost";
  const [formData, setFormData] = useState<BookingFormData>({
    booker_name: '',
    booker_email: '',
    selected_date: '',
    selected_time: '',
    custom_start_time: '',
  });
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [isLoadingTimes, setIsLoadingTimes] = useState(false);
  const [modal, setModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'success' | 'error';
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'error'
  });

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      loadEventType();
    }
  }, [params.slug]);

  useEffect(() => {
    if (selectedDate && eventType && !loadingRef.current && !isFirstRender.current) {
      loadBookings();
    }
  }, [selectedDate, eventType?.id]);

  const loadEventType = async () => {
    try {
      setIsLoading(true);
      const res = await eventTypeApi.getBySlug(params.slug as string);
      if (res.status === 'success' && res.data) {
        setEventType(res.data);
      } else {
        setError('Event type not found');
      }
    } catch (error) {
      console.error('Failed to load event type:', error);
      setError('Failed to load event type');
    } finally {
      setIsLoading(false);
    }
  };

  const loadBookings = async () => {
    if (!eventType || !selectedDate || loadingRef.current) return;

    try {
      loadingRef.current = true;
      setIsLoadingTimes(true);
      // Format date to YYYY-MM-DD in local timezone
      const formattedDate = selectedDate.toLocaleDateString('en-CA');
      
      const res = await bookingApi.getByEventTypeAndDate(
        eventType.id,
        formattedDate
      );
      if (res.status === 'success' && res.data) {
        setBookings(res.data);
        calculateAvailableTimeSlots(res.data);
      }
    } catch (error) {
      console.error('Failed to load bookings:', error);
    } finally {
      loadingRef.current = false;
      setIsLoadingTimes(false);
    }
  };

  const calculateAvailableTimeSlots = (existingBookings: Booking[]) => {
    if (!eventType || !selectedDate) return;

    // Parse and transform availability rules
    const parsedAvailabilityRules = {
      ...eventType.availability_rules,
      weekly: eventType.availability_rules.weekly.map(day => {
        const ranges = typeof day.ranges === 'string' ? JSON.parse(day.ranges || '[]') : day.ranges;
        return {
          ...day,
          ranges,
          day: typeof day.day === 'string' ? parseInt(day.day) : day.day,
          available: typeof day.available === 'string' ? day.available === 'true' : day.available
        };
      })
    };

    const timeToMinutes = (timeString: string) => {
      const [hours, minutes] = timeString.split(':').map(Number);
      return hours * 60 + minutes;
    };

    const minutesToTime = (totalMinutes: number) => {
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    };

    const eventTimezone = parsedAvailabilityRules.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;

    const formatter = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: eventTimezone
    });

    const selectedDateString = formatter.format(selectedDate);
    const dayOfWeek = selectedDate.getDay();

    const bookedTimes = new Set(
      existingBookings.map(booking => 
        booking.selected_time.substring(0, 5)
      )
    );

    let timeRanges: Array<{ start: string; end: string }> = [];

    if (parsedAvailabilityRules.holidays && parsedAvailabilityRules.holidays.some(holiday => holiday.date === selectedDateString)) {
      timeRanges = [{ start: '00:00', end: '23:59' }];
    } else {
      const dateSpecific = parsedAvailabilityRules.date_specific?.find(d => d.date === selectedDateString);
      if (dateSpecific) {
        timeRanges = dateSpecific.ranges;
      } else {
        const weeklyDay = parsedAvailabilityRules.weekly.find(w => w.day === dayOfWeek);
        if (weeklyDay?.available) {
          timeRanges = weeklyDay.ranges;
        }
      }
    }

    const slots: TimeSlot[] = [];

    timeRanges.forEach(range => {
      let rangeStartMinutes = timeToMinutes(range.start);
      const rangeEndMinutes = timeToMinutes(range.end);

      const now = new Date();
      const nowInEventTimezoneFormatted = new Intl.DateTimeFormat('en-CA', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit',
        hourCycle: 'h23', // Use 24-hour format for easier parsing
        timeZone: eventTimezone
      }).format(now);

      const [currentDateString, currentTimeString] = nowInEventTimezoneFormatted.split(', ');
      const nowInEventTimezoneMinutes = timeToMinutes(currentTimeString.substring(0, 5));

      const gracePeriodMinutes = nowInEventTimezoneMinutes + 15;

      if (selectedDateString === currentDateString) {
        if (rangeStartMinutes < gracePeriodMinutes) {
          let nextSlotMinutes = gracePeriodMinutes;
          const remainder = nextSlotMinutes % 15;
          if (remainder > 0) {
            nextSlotMinutes += (15 - remainder);
          }
          rangeStartMinutes = Math.max(rangeStartMinutes, nextSlotMinutes);
        }
      }

      let slotStartMinutes = rangeStartMinutes;

      while (slotStartMinutes < rangeEndMinutes) {
        const slotEndMinutes = slotStartMinutes + eventType.duration;

        if (slotEndMinutes > rangeEndMinutes) {
          break;
        }

        const slotStartString = minutesToTime(slotStartMinutes);
        const slotEndString = minutesToTime(slotEndMinutes);

        const isAvailable = !bookedTimes.has(slotStartString);

        slots.push({
          start: slotStartString,
          end: slotEndString,
          isAvailable,
        });

        slotStartMinutes += 15;
      }
    });

    slots.sort((a, b) => a.start.localeCompare(b.start));
    setAvailableTimeSlots(slots);
  };

  const calculateEndTime = (startTime: string) => {
    if (!eventType || !startTime) return '';
    
    const [hours, minutes] = startTime.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(hours, minutes);
    
    const endDate = new Date(startDate.getTime() + eventType.duration * 60000);
    return endDate.toTimeString().slice(0, 5);
  };

  const formatTimezone = (timezone: string) => {
    try {
      const date = new Date();
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        timeZoneName: 'short'
      });
      return formatter.format(date).split(' ').pop() || timezone;
    } catch (error) {
      return timezone;
    }
  };

  const isDayAvailable = (day: number, dayOfWeek: number, date: Date) => {
    if (!eventType?.availability_rules) return false;

    // Parse and transform availability rules
    const parsedAvailabilityRules = {
      ...eventType.availability_rules,
      weekly: eventType.availability_rules.weekly.map(day => {
        const ranges = typeof day.ranges === 'string' ? JSON.parse(day.ranges || '[]') : day.ranges;
        return {
          ...day,
          ranges,
          day: typeof day.day === 'string' ? parseInt(day.day) : day.day,
          available: typeof day.available === 'string' ? day.available === 'true' : day.available
        };
      })
    };

    const eventTimezone = parsedAvailabilityRules.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
    const formatter = new Intl.DateTimeFormat('en-CA', { 
      year: 'numeric', 
      month: '2-digit', 
      day: '2-digit',
      timeZone: eventTimezone 
    });

    const checkDateString = formatter.format(date);
    const todayString = formatter.format(new Date());

    if (checkDateString < todayString) {
      return false;
    }

    // Check if it's a holiday - return false if it is
    if (parsedAvailabilityRules.holidays && parsedAvailabilityRules.holidays.some(holiday => holiday.date === checkDateString)) {
      return false;
    }

    const dateSpecific = parsedAvailabilityRules.date_specific?.find(d => d.date === checkDateString);
    if (dateSpecific) {
      return dateSpecific.ranges.length > 0;
    }

    const weeklyDay = parsedAvailabilityRules.weekly.find(w => w.day === dayOfWeek);
    return weeklyDay?.available || false;
  };

  const handleDateSelect = (date: Date) => {
    const localDate = new Date(date);
    localDate.setHours(0, 0, 0, 0);
    
    setSelectedDate(localDate);
    setSelectedTime(null);
    setIsCustomTime(false);
    setFormData(prev => ({
      ...prev,
      selected_date: localDate.toLocaleDateString('en-CA'),
      selected_time: '',
      custom_start_time: '',
    }));
  };

  const handleTimeSelect = (timeSlot: TimeSlot) => {
    if (!timeSlot.isAvailable) return;
    
    setSelectedTime(timeSlot.start);
    setIsCustomTime(false);
    setFormData(prev => ({
      ...prev,
      selected_time: timeSlot.start,
      custom_start_time: '',
    }));
  };

  const handleCustomTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setFormData(prev => ({
      ...prev,
      custom_start_time: value,
      selected_time: value,
    }));
    setSelectedTime(value);
    setError('');
  };

  const isCustomTimeAvailable = (time: string) => {
    if (!time) return true;
    
    const matchingSlot = availableTimeSlots.find(slot => 
      slot.start === time && slot.isAvailable
    );
    
    return !matchingSlot;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventType || !selectedDate || !selectedTime) return;

    try {
      setIsSubmitting(true);
      const bookingData = {
        event_type_id: eventType.id,
        booker_name: formData.booker_name,
        booker_email: formData.booker_email,
        selected_date: formData.selected_date,
        selected_time: formData.selected_time
      };

      const res = await bookingApi.create(bookingData);
      if (res.status === 'success') {
        setModal({
          isOpen: true,
          title: 'Success',
          message: 'Your booking has been confirmed!',
          type: 'success'
        });
      }
    } catch (error: any) {
      console.error('Failed to create booking:', error);
      
      let errorMessage = 'Failed to create booking. Please try again.';
      let errorTitle = 'Booking Failed';

      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }

      setModal({
        isOpen: true,
        title: errorTitle,
        message: errorMessage,
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseModal = () => {
    setModal(prev => ({ ...prev, isOpen: false }));
    if (modal.type === 'success') {
      router.push('/login');
    }
  };

  const handlePrevMonth = () => {
    setCurrentMonth(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() - 1);
      newDate.setHours(0, 0, 0, 0);
      return newDate;
    });
  };

  const handleNextMonth = () => {
    setCurrentMonth(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + 1);
      newDate.setHours(0, 0, 0, 0);
      return newDate;
    });
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const day = firstDay.getDay();
    return day === 0 ? 6 : day - 1;
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loading size="lg" />
      </div>
    );
  }

  if (error || !eventType) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-red-500">{error || 'Event type not found'}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <div className="flex-1 flex flex-col md:flex-row gap-8 px-8 py-8 max-w-7xl mx-auto w-full">
        {/* Left: Event Info & Calendar */}
        <div className="w-full md:w-2/3 lg:w-3/5">
          <div className="bg-white rounded-lg shadow p-0 md:p-0 border">
            <div className="bg-blue-900 text-white text-sm px-4 py-2 rounded-t-lg">
              Select a date and time to book this event
            </div>
            <div className="flex flex-col md:flex-row">
              {/* Event Info */}
              <div className="flex-1 p-6 border-r border-gray-100">
                <div className="mb-4">
                  <div className="flex items-center gap-3 mb-4">
                    {eventType.creator?.avatar ? (
                      <img
                        src={`${apiUrl}/assets/uploads/users/avatars/${eventType.creator.avatar}`}
                        alt={eventType.creator.name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-medium">
                        {eventType.creator?.name?.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="font-medium">{eventType.creator?.name}</div>
                    </div>
                  </div>
                  <div className="text-2xl font-bold mt-1">{eventType.name}</div>
                  <div className="flex items-center gap-2 text-gray-500 mt-2">
                    <span>🕒 {eventType.duration} min</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-500 mt-1">
                    <span>📍 
                      {eventType.location === 'google_meet' ? 'Google Meeting' : 'Offline'}
                    </span>
                  </div>
                  {eventType.description && (
                    <div className="mt-4 text-gray-600 overflow-y-auto break-words whitespace-pre-wrap w-full max-w-[300px]">
                      {eventType.description}
                    </div>
                  )}

                  {eventType.banner && (
                  <div className="mb-4">
                    <img 
                      src={`${apiUrl}/assets/uploads/event-types/${eventType.banner}`}
                      alt="Event banner"
                      className="w-full h-48 object-cover rounded-lg"
                    />
                  </div>
                )}
                </div>
              </div>
              {/* Calendar */}
              <div className="flex-1 p-6">
                <div className="text-center font-medium mb-2">Select a Date & Time</div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <button
                      onClick={handlePrevMonth}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      &lt;
                    </button>
                    <span className="text-gray-700 font-semibold">
                      {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
                    </span>
                    <button
                      onClick={handleNextMonth}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      &gt;
                    </button>
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-xs text-gray-500 mb-2">
                    {daysOfWeek.map(day => (
                      <span key={day.value}>{day.label}</span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-sm">
                    {/* Add empty cells for days before the 1st */}
                    {Array.from(
                      { length: getFirstDayOfMonth(currentMonth) },
                      (_, i) => (
                        <div key={`empty-${i}`} className="w-8 h-8"></div>
                      )
                    )}
                    {/* Add days of the month */}
                    {Array.from(
                      { length: getDaysInMonth(currentMonth) },
                      (_, i) => {
                        const day = i + 1;
                        const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
                        const dayOfWeek = date.getDay();
                        const isAvailable = isDayAvailable(day, dayOfWeek, date);
                        const isSelected = selectedDate && 
                          selectedDate.getDate() === day &&
                          selectedDate.getMonth() === currentMonth.getMonth() &&
                          selectedDate.getFullYear() === currentMonth.getFullYear();

                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              if (isAvailable) {
                                handleDateSelect(date);
                              }
                            }}
                            className={cn(
                              'px-2 py-1 rounded-full transition-colors',
                              isAvailable
                                ? 'bg-blue-100 text-blue-700 hover:bg-blue-200 cursor-pointer'
                                : 'text-gray-400 cursor-not-allowed',
                              isSelected && 'bg-blue-500 text-white hover:bg-blue-600'
                            )}
                            disabled={!isAvailable}
                          >
                            {day}
                          </button>
                        );
                      }
                    )}
                  </div>
                  <div className="mt-4 text-xs text-gray-500 text-center">
                    Time zone<br />
                    {eventType.availability_rules?.timezone ? 
                      formatTimezone(eventType.availability_rules.timezone) : 
                      'Indochina Time (10:09)'}
                  </div>
                </div>
                {selectedDate && (
                  <div className="mt-4">
                    <div className="text-center font-medium mb-2">Available Times</div>
                    {isLoadingTimes ? (
                      <div className="grid grid-cols-3 gap-2 max-h-[300px] overflow-y-auto">
                        {Array.from({ length: 9 }).map((_, index) => (
                          <LoadingTimeSlot key={index} />
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 max-h-[300px] overflow-y-auto">
                        {availableTimeSlots.map((timeSlot, index) => (
                          <Button
                            key={index}
                            variant={selectedTime === timeSlot.start && !isCustomTime ? 'primary' : 'secondary'}
                            className={cn(
                              'w-full',
                              !timeSlot.isAvailable && 'opacity-50 cursor-not-allowed'
                            )}
                            onClick={() => handleTimeSelect(timeSlot)}
                            disabled={!timeSlot.isAvailable}
                          >
                            {timeSlot.start} - {timeSlot.end}
                          </Button>
                        ))}
                      </div>
                    )}
                    {/* <div className="mt-4">
                      <Button
                        variant={isCustomTime ? 'primary' : 'secondary'}
                        className="w-full"
                        onClick={() => {
                          setIsCustomTime(true);
                          setSelectedTime(null);
                          setFormData(prev => ({
                            ...prev,
                            selected_time: '',
                            custom_start_time: '',
                          }));
                        }}
                      >
                        Suggest Custom Time
                      </Button>
                    </div> */}
                    {isCustomTime && selectedDate && (
                      <div className="space-y-2 mt-4">
                        <Input
                          label="Start Time"
                          name="custom_start_time"
                          type="time"
                          value={formData.custom_start_time}
                          onChange={handleCustomTimeChange}
                          required
                        />
                        {formData.custom_start_time && (
                          <>
                            {isCustomTimeAvailable(formData.custom_start_time) ? (
                              <div className="text-sm text-gray-600">
                                End Time: {calculateEndTime(formData.custom_start_time)}
                              </div>
                            ) : (
                              <div className="text-sm text-yellow-600">
                                This time slot is already available in the list above. Please select it from there.
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Booking Form */}
        <div className="w-full md:w-1/3 lg:w-2/5">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Book This Event</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Your Name"
                name="booker_name"
                value={formData.booker_name}
                onChange={handleInputChange}
                required
                disabled={!selectedDate || (!selectedTime && !isCustomTime)}
              />
              <Input
                label="Your Email"
                name="booker_email"
                type="email"
                value={formData.booker_email}
                onChange={handleInputChange}
                required
                disabled={!selectedDate || (!selectedTime && !isCustomTime)}
              />
              {selectedDate && (
                <div className="text-sm text-gray-600">
                  Selected Date: {selectedDate.toLocaleDateString('vi-VN')}
                </div>
              )}
              {selectedTime && !isCustomTime && (
                <div className="text-sm text-gray-600">
                  Selected Time: {selectedTime}
                </div>
              )}
              <Button
                type="submit"
                className="w-full"
                disabled={!selectedDate || (!selectedTime && !isCustomTime) || isSubmitting}
                isLoading={isSubmitting}
              >
                Book Now
              </Button>
              {error && (
                <div className="text-red-500 text-sm mt-2">{error}</div>
              )}
            </form>
          </div>
        </div>
      </div>
      
      <Modal
        isOpen={modal.isOpen}
        onClose={handleCloseModal}
        title={modal.title}
        message={modal.message}
        type={modal.type}
      />
    </div>
  );
} 