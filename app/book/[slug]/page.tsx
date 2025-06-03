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

export default function BookingPage() {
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

    const availabilityRules = eventType.availability_rules as {
      weekly: Array<{
        day: number;
        available: boolean;
        ranges: Array<{ start: string; end: string }>;
      }>;
      date_specific: Array<{
        date: string;
        ranges: Array<{ start: string; end: string }>;
      }>;
      holidays: string[];
      timezone: string;
    };

    // Get event type timezone or use local timezone as fallback
    const eventTimezone = availabilityRules.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;

    // Create a formatter for YYYY-MM-DD in the target timezone
    const formatter = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: eventTimezone });

    // Format the selected date to YYYY-MM-DD in the event type's timezone for consistency
    const selectedDateString = formatter.format(selectedDate);
    const dayOfWeek = selectedDate.getDay(); // Keep local day of week for weekly rules

    console.log(`calculateAvailableTimeSlots for date: ${selectedDateString}, dayOfWeek: ${dayOfWeek}, timezone: ${eventTimezone}`);
    console.log('Availability rules:', availabilityRules);

    // Convert booked times to HH:mm format for comparison (assuming booked times are stored in a consistent format)
    const bookedTimes = new Set(
      existingBookings.map(booking => 
        booking.selected_time.substring(0, 5) // Convert "10:00:00" to "10:00"
      )
    );

    let timeRanges: Array<{ start: string; end: string }> = [];

    // Check if it's a holiday (compare with formatted selected date string)
    if (availabilityRules.holidays.includes(selectedDateString)) {
      console.log(`Match found in holidays for ${selectedDateString}`);
      // For holidays, use the full day range
      timeRanges = [{ start: '00:00', end: '23:59' }];
    } else {
      // Check if there's a date-specific override (compare with formatted selected date string)
      const dateSpecific = availabilityRules.date_specific.find(d => {
        console.log(`Comparing date_specific rule date ${d.date} with selected date ${selectedDateString}`);
        return d.date === selectedDateString;
      });
      if (dateSpecific) {
        console.log('Match found in date_specific:', dateSpecific);
        timeRanges = dateSpecific.ranges;
      } else {
        // Use weekly availability
        const weeklyDay = availabilityRules.weekly.find(w => w.day === dayOfWeek);
         console.log(`No date_specific or holiday match, checking weekly for dayOfWeek ${dayOfWeek}:`, weeklyDay);
        if (weeklyDay?.available) {
          timeRanges = weeklyDay.ranges;
        }
      }
    }

    console.log('Using time ranges for slot generation:', timeRanges);

    const slots: TimeSlot[] = [];

    timeRanges.forEach(range => {
      const [startHour, startMinute] = range.start.split(':').map(Number);
      const [endHour, endMinute] = range.end.split(':').map(Number);
      
      // Create Date objects for comparison in the target timezone
      // We need to be careful here to create Date objects that represent the times
      // within the *selected day* in the *event's timezone*. 
      // Constructing with YYYY-MM-DDTHH:mm:ss in the target timezone is tricky.
      // A simpler approach is to work with time components and compare times relative to the day.

       // For slot generation, let's stick to simple time strings and compare
       // within the bounds of the range for the *current* day.

       const rangeStartTime = new Date(`2000-01-01T${range.start}:00`);
       const rangeEndTime = new Date(`2000-01-01T${range.end}:00`);

       let slotStartTime = new Date(`2000-01-01T${range.start}:00`);

       // Adjust start time to be at least 15 minutes from now if selecting today
      const now = new Date();
      // Need to get 'now' in the event's timezone to compare correctly
      const nowInEventTimezone = new Date(now.toLocaleString('en-CA', { timeZone: eventTimezone }));
      const gracePeriodInEventTimezone = new Date(nowInEventTimezone.getTime() + 15 * 60000);

      // Only apply grace period if the selected date is today in the event timezone
      const todayInEventTimezoneString = formatter.format(now);

      if (selectedDateString === todayInEventTimezoneString) {
         // Compare times only
         const slotStartTimeToday = new Date(`2000-01-01T${slotStartTime.toTimeString().slice(0, 8)}`); // Get time part only
         const gracePeriodTimeToday = new Date(`2000-01-01T${gracePeriodInEventTimezone.toTimeString().slice(0, 8)}`); // Get time part only


         if (slotStartTimeToday < gracePeriodTimeToday) {
            // Find the next 15-minute increment after the grace period time
            const nextSlotTimeToday = new Date(gracePeriodTimeToday);
            const minutes = nextSlotTimeToday.getMinutes();
            const remainder = minutes % 15;
            if (remainder > 0) {
              nextSlotTimeToday.setMinutes(minutes + (15 - remainder));
            }
            nextSlotTimeToday.setSeconds(0, 0);

            // If the calculated next slot time is after the original slot start time for today, update slotStartTime
             if (nextSlotTimeToday > slotStartTimeToday) {
                // Update slotStartTime to the new time, keeping the date part arbitrary (e.g., 2000-01-01)
                 slotStartTime = new Date(`2000-01-01T${nextSlotTimeToday.toTimeString().slice(0, 5)}:00`);
             }
         }
      }


      while (slotStartTime < rangeEndTime) {
        const slotEndTime = new Date(slotStartTime.getTime() + eventType.duration * 60000);

        // Ensure the slot end time is within the range end time
        if (slotEndTime > rangeEndTime) {
          break; // Stop generating slots for this range
        }

        const slotStartString = slotStartTime.toTimeString().slice(0, 5);
        const slotEndString = slotEndTime.toTimeString().slice(0, 5);

        // Check if this slot overlaps with any booked time
        const isAvailable = !bookedTimes.has(slotStartString);

        slots.push({
          start: slotStartString,
          end: slotEndString,
          isAvailable,
        });

        // Move to next slot (increment by 15 minutes)
        slotStartTime.setMinutes(slotStartTime.getMinutes() + 15);
      }
    });

    // Sort slots by start time
    slots.sort((a, b) => a.start.localeCompare(b.start));
    console.log('Generated slots:', slots);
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

  // Add this function to format timezone display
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

    const availabilityRules = eventType.availability_rules as {
      weekly: Array<{
        day: number;
        available: boolean;
        ranges: Array<{ start: string; end: string }>;
      }>;
      date_specific: Array<{
        date: string;
        ranges: Array<{ start: string; end: string }>;
      }>;
      holidays: string[];
      timezone: string;
    };

    // Get event type timezone or use local timezone as fallback
    const eventTimezone = availabilityRules.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;

    // Create a formatter for YYYY-MM-DD in the target timezone
    const formatter = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: eventTimezone });

    // Format the input date to YYYY-MM-DD in the target timezone for comparison
    const checkDateString = formatter.format(date);

    // Format today's date to YYYY-MM-DD in the target timezone for comparison
    const todayString = formatter.format(new Date());

    console.log(`Checking availability for day ${day} (formatted: ${checkDateString}), dayOfWeek: ${dayOfWeek}`);
    console.log(`Comparing formatted date ${checkDateString} with today ${todayString} in timezone ${eventTimezone}`);


    // Check if the day is in the past (compare formatted YYYY-MM-DD strings)
    if (checkDateString < todayString) {
      console.log('Day is in the past, not available');
      return false;
    }

    console.log('Availability rules:', availabilityRules);

    // Check if it's a holiday (compare with formatted YYYY-MM-DD string)
    if (availabilityRules.holidays.includes(checkDateString)) {
      console.log('Found holiday, available');
      return true; // Holidays are fully available
    }

    // Check if there's a date-specific override (compare with formatted YYYY-MM-DD string)
    const dateSpecific = availabilityRules.date_specific.find(d => {
      console.log('Comparing date specific rule date:', { ruleDate: d.date, checkDateString });
      return d.date === checkDateString;
    });

    if (dateSpecific) {
      console.log('Found date specific rule:', dateSpecific);
      const isAvailable = dateSpecific.ranges.length > 0;
      console.log('Date specific availability:', isAvailable);
      return isAvailable;
    }

    // Check weekly availability (using local day of week)
    const weeklyDay = availabilityRules.weekly.find(w => w.day === dayOfWeek);
    console.log('Weekly rule for day of week', dayOfWeek, ':', weeklyDay);

    const isAvailable = weeklyDay?.available || false;
    console.log('Weekly availability:', isAvailable);
    return isAvailable;
  };

  const handleDateSelect = (date: Date) => {
    // Create a new date object and set to start of day in local timezone
    const localDate = new Date(date);
    localDate.setHours(0, 0, 0, 0);
    
    setSelectedDate(localDate);
    setSelectedTime(null);
    setIsCustomTime(false);
    setFormData(prev => ({
      ...prev,
      selected_date: localDate.toLocaleDateString('en-CA'), // YYYY-MM-DD format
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
    setError(''); // Clear any previous error
  };

  const isCustomTimeAvailable = (time: string) => {
    if (!time) return true;
    
    // Check if the time matches any existing time slot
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
    setError('');
    setIsSubmitting(true);

    try {
      if (!eventType) throw new Error('Event type not found');
      
      // Check if custom time is already available
      if (isCustomTime && isCustomTimeAvailable(formData.selected_time)) {
        setModal({
          isOpen: true,
          title: 'Invalid Time Slot',
          message: 'This time slot is already available in the list. Please select it from there.',
          type: 'error'
        });
        setIsSubmitting(false);
        return;
      }

      const bookingData = {
        event_type_id: eventType.id,
        booker_name: formData.booker_name,
        booker_email: formData.booker_email,
        selected_date: formData.selected_date,
        selected_time: formData.selected_time,
      };

      const res = await bookingApi.create(bookingData);
      if (res.status === 'success') {
        setModal({
          isOpen: true,
          title: 'Booking Successful',
          message: 'Your booking has been created successfully!',
          type: 'success'
        });
      } else {
        setModal({
          isOpen: true,
          title: 'Booking Failed',
          message: res.message || 'Failed to create booking',
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Failed to create booking:', error);
      setModal({
        isOpen: true,
        title: 'Booking Failed',
        message: 'Failed to create booking. Please try again.',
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
    // Convert Sunday (0) to 7, then subtract 1 to get Monday (1) to Sunday (7)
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
                  <div className="text-2xl font-bold mt-1">{eventType.name}</div>
                  <div className="flex items-center gap-2 text-gray-500 mt-2">
                    <span>🕒 {eventType.duration} min</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-500 mt-1">
                    <span>📍 {eventType.location}</span>
                  </div>
                  {eventType.description && (
                    <div className="mt-4 text-gray-600">
                      {eventType.description}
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
                        // Create date object using UTC to avoid timezone issues affecting date
                        const date = new Date(Date.UTC(currentMonth.getFullYear(), currentMonth.getMonth(), day));
                        const dayOfWeek = date.getUTCDay(); // Use UTC day of week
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
                    <div className="mt-4">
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
                    </div>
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