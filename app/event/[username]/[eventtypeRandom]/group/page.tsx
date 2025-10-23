'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { eventTypeApi, bookingApi } from '@/lib/api';
import { EventType, Booking } from '@/types/api';
import { Button, Input, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/common';
import { Loading } from '@/components/common';
import { cn } from '@/utils/cn';
import { useAuth } from '@/contexts/AuthContext';
import PaymentQRCode from '@/components/PaymentQRCode';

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
  booker_phone: string;
  selected_date: string;
  selected_time: string;
  custom_start_time: string;
}

interface TimeSlot {
  start: string;
  end: string;
  isAvailable: boolean;
}

interface AvailabilityRules {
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
  holidays: Array<{ date: string; name: string }>;
  timezone: string;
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
            className='text-black'
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};

export default function GroupBookingPage() {
  const params = useParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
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
    booker_phone: '',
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
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
  }>({
    isOpen: false
  });
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      loadEventType();
    }
  }, [params.username, params.eventtypeRandom]);

  useEffect(() => {
    if (selectedDate && eventType && !loadingRef.current && !isFirstRender.current) {
      loadBookings();
    }
  }, [selectedDate, eventType?.id]);

  useEffect(() => {
    if (eventType?.type === 'group' && eventType.scheduled_time) {
      // Get date and time parts directly from the ISO string to avoid timezone conversion issues
      const dateString = eventType.scheduled_time.split('T')[0]; // YYYY-MM-DD
      const timeString = eventType.scheduled_time.split('T')[1].substring(0, 5); // HH:mm
      
      // Create a Date object from the date string only, to avoid time shift
      const scheduledDate = new Date(dateString);

      setSelectedDate(scheduledDate);
      setSelectedTime(timeString);
      setFormData(prev => ({
        ...prev,
        selected_date: dateString, // Directly use the YYYY-MM-DD string
        selected_time: timeString,
      }));
    }
  }, [eventType]);

  const loadEventType = async () => {
    try {
      setIsLoading(true);
      const slug = `${params.username}/${params.eventtypeRandom}`;
      const res = await eventTypeApi.getBySlug(slug);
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
      
      // For group Liblink, use the date directly from formData to avoid timezone issues
      const formattedDate = eventType.type === 'group' && formData.selected_date 
        ? formData.selected_date 
        : selectedDate.toLocaleDateString('en-CA');
      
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

    const availabilityRules = eventType.availability_rules as unknown as AvailabilityRules;

    const timeToMinutes = (timeString: string) => {
      const [hours, minutes] = timeString.split(':').map(Number);
      return hours * 60 + minutes;
    };

    const minutesToTime = (totalMinutes: number) => {
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    };

    // Get event type timezone or use local timezone as fallback
    const eventTimezone = availabilityRules.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;

    // Create a formatter for YYYY-MM-DD in the target timezone
    const formatter = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: eventTimezone });

    // Format the selected date to YYYY-MM-DD in the event type's timezone for consistency
    const selectedDateString = formatter.format(selectedDate);
    const dayOfWeek = selectedDate.getDay(); // Keep local day of week for weekly rules

    const bookedTimes = new Set(
      existingBookings.map(booking => 
        booking.selected_time.substring(0, 5) // Convert "10:00:00" to "10:00"
      )
    );

    let timeRanges: Array<{ start: string; end: string }> = [];

    // Check if it's a holiday (compare with formatted selected date string)
    if (availabilityRules.holidays.some(holiday => holiday.date === selectedDateString)) {
      timeRanges = [{ start: '00:00', end: '23:59' }];
    } else {
      // Check if there's a date-specific override (compare with formatted selected date string)
      const dateSpecific = availabilityRules.date_specific.find(d => {
        return d.date === selectedDateString;
      });
      if (dateSpecific) {
        timeRanges = dateSpecific.ranges;
      } else {
        // Use weekly availability
        const weeklyDay = availabilityRules.weekly.find(w => w.day === dayOfWeek);
        if (weeklyDay?.available) {
          timeRanges = weeklyDay.ranges;
        }
      }
    }

    const slots: TimeSlot[] = [];

    timeRanges.forEach(range => {
      let rangeStartMinutes = timeToMinutes(range.start);
      const rangeEndMinutes = timeToMinutes(range.end);

      // Grace period calculation
      const now = new Date();
      const nowInEventTimezoneFormatted = new Intl.DateTimeFormat('en-CA', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit',
        hourCycle: 'h23', // Use 24-hour format for easier parsing
        timeZone: eventTimezone
      }).format(now);

      const [currentDateString, currentTimeString] = nowInEventTimezoneFormatted.split(', ');
      const nowInEventTimezoneMinutes = timeToMinutes(currentTimeString.substring(0, 5)); // HH:mm

      const gracePeriodMinutes = nowInEventTimezoneMinutes + 15; // 15 minutes grace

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
          break; // Stop generating slots for this range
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

    // Sort slots by start time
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

    const availabilityRules = eventType.availability_rules as unknown as AvailabilityRules;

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
    if (availabilityRules.holidays.some(holiday => holiday.date === checkDateString)) {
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

  const handleButtonClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventType || !selectedDate || !selectedTime) return;

    // Block booking if event is inactive
    if (eventType.status === false) {
      setModal({
        isOpen: true,
        title: 'Event Inactive',
        message: 'This event is inactive and not available for booking.',
        type: 'error'
      });
      return;
    }

    // Check if event has already started
    if (eventType.scheduled_time) {
      const eventDateTime = new Date(eventType.scheduled_time);
      const now = new Date();
      
      if (now >= eventDateTime) {
        setModal({
          isOpen: true,
          title: 'Event Started',
          message: 'This event has already started. You cannot book it anymore.',
          type: 'error'
        });
        return;
      }
    }

    // For paid events, show confirmation modal
    if (eventType.is_paid) {
      setConfirmModal({ isOpen: true });
    } else {
      // For free events, submit directly
      handleSubmit(e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventType || !selectedDate || !selectedTime) return;

    // Block booking if event is inactive
    if (eventType.status === false) {
      setModal({
        isOpen: true,
        title: 'Event Inactive',
        message: 'This event is inactive and not available for booking.',
        type: 'error'
      });
      return;
    }

    // Check if event has already started
    if (eventType.scheduled_time) {
      const eventDateTime = new Date(eventType.scheduled_time);
      const now = new Date();
      
      if (now >= eventDateTime) {
        setModal({
          isOpen: true,
          title: 'Registration Closed',
          message: 'Registration for this event has closed as the event has already started.',
          type: 'error'
        });
        return;
      }
    }

    try {
      setIsSubmitting(true);
      const bookingData = {
        event_type_id: eventType.id,
        booker_name: formData.booker_name,
        booker_email: formData.booker_email,
        booker_phone: formData.booker_phone,
        selected_date: formData.selected_date,
        selected_time: formData.selected_time
      };

       const res = await bookingApi.create(bookingData);
       if (res.status === 'success') {
         const newlyCreated = res.data as unknown as Booking;
         setCreatedBooking(newlyCreated || null);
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

  const handleConfirmBooking = async () => {
    setConfirmModal({ isOpen: false });
    setIsSubmitting(true);
    setError('');

    if (!eventType || !selectedDate) {
      setModal({
        isOpen: true,
        title: 'Booking Failed',
        message: 'Missing required information. Please try again.',
        type: 'error'
      });
      setIsSubmitting(false);
      return;
    }

    try {
      const bookingData = {
        ...formData,
        event_type_id: eventType.id,
        selected_date: selectedDate.toLocaleDateString('en-CA'),
        selected_time: isCustomTime ? formData.custom_start_time : formData.selected_time
      };

      const res = await bookingApi.create(bookingData);
      if (res.status === 'success') {
        const newlyCreated = res.data as unknown as Booking;
        setCreatedBooking(newlyCreated || null);
        setModal({
          isOpen: true,
          title: 'Booking Submitted',
          message: 'Your booking has been submitted. Please wait for the host to confirm your payment. You will receive a confirmation email once approved.',
          type: 'success'
        });
      } else {
        setModal({
          isOpen: true,
          title: 'Booking Failed',
          message: res.message || 'Failed to submit booking. Please try again.',
          type: 'error'
        });
      }
    } catch (error: any) {
      setModal({
        isOpen: true,
        title: 'Booking Failed',
        message: error.response?.data?.message || 'Failed to submit booking. Please try again.',
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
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
      {/* Header */}
      <div className="flex items-center justify-between px-8 py-4 border-b bg-white sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-purple-500 mr-2" />
          <h2 className="text-lg font-semibold">{eventType.name}</h2>
        </div>
      </div>

      {/* Main content: two columns */}
      <div className="flex-1 flex flex-col md:flex-row gap-8 px-8 py-8 max-w-7xl mx-auto w-full">
        {/* Left: Calendar or Group Info */}
        {eventType.type === 'one_on_one' ? (
          <div className="w-full md:w-2/3 lg:w-3/5">
            <div className="bg-white rounded-lg shadow p-0 md:p-0 border">
              <div className="bg-blue-900 text-white text-sm px-4 py-2 rounded-t-lg">
                Select a date and time
              </div>
              <div className="flex flex-col md:flex-row">
                {/* Calendar */}
                <div className="flex-1 p-6 border-r border-gray-100">
                  <div className="text-center font-medium mb-2">Select a Date & Time</div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-gray-700 font-semibold">May 2025</span>
                      <span className="text-gray-400">&gt;</span>
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-xs text-gray-500 mb-2">
                      {daysOfWeek.map(day => (
                        <span key={day.value}>{day.label}</span>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-sm">
                      {/* Add empty cells for days before the 1st (Monday is the first column) */}
                      {Array.from({ length: (new Date(2025, 4, 1).getDay() + 6) % 7 }, (_, i) => (
                        <div key={`empty-${i}`} className="w-8 h-8"></div>
                      ))}
                      {Array.from({ length: 31 }, (_, i) => {
                        const day = i + 1;
                        // Calculate the day of week (0-6, where 0 is Sunday)
                        const date = new Date(2025, 4, day); // Month is 0-based, so 4 is May
                        const dayOfWeek = date.getDay(); // 0 is Sunday, 6 is Saturday
                        const isAvailable = isDayAvailable(day, dayOfWeek, date);
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              if (isAvailable) {
                                console.log(`Selected day: ${day}, day of week: ${dayOfWeek} (${daysOfWeek[dayOfWeek].label})`);
                              }
                            }}
                            className={cn(
                              'px-2 py-1 rounded-full transition-colors',
                              isAvailable
                                ? 'bg-blue-100 text-blue-700 hover:bg-blue-200 cursor-pointer'
                                : 'text-gray-400 cursor-not-allowed'
                            )}
                            disabled={!isAvailable}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-4 text-xs text-gray-500 text-center">
                      Time zone<br />Indochina Time (10:09)
                    </div>
                  </div>
                  <div className="mt-4 flex justify-center">
                    <Button variant="secondary" size="sm">Troubleshoot</Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full md:w-2/3 lg:w-3/5">
            <div className="bg-white rounded-lg shadow p-6 border">
              <div className="space-y-4">
                {eventType?.banner && (
                  <div className="mb-4 flex justify-center"> 
                    <div className="w-full md:w-auto md:max-w-sm">
                      <img 
                        src={`${apiUrl}/assets/uploads/event-types/${eventType.banner}`}
                        alt="Event banner"
                        className="w-full h-full object-contain rounded-lg mx-auto"
                      />
                    </div>
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-semibold">{eventType.name}</h3>
                  <p className="text-gray-600 mt-1">
                    This is a group meeting with a maximum of {eventType.max_participants} participants.
                  </p>
                </div>
                <div>
                  <h4 className="font-medium">Scheduled Time</h4>
                  <p className="text-gray-700 mt-1">
                    {eventType.scheduled_time ? (() => {
                      const [date, time] = eventType.scheduled_time.split('T');
                      const [hours, minutes] = time.split(':');
                      const hour = parseInt(hours);
                      const ampm = hour >= 12 ? 'PM' : 'AM';
                      const hour12 = hour % 12 || 12;
                      return `${date} ${hour12}:${minutes} ${ampm}`;
                    })() : 'No scheduled time set'}
                  </p>
                </div>
                <div>
                  <h4 className="font-medium">Location</h4>
                  <p className="text-gray-700 mt-1">
                    {eventType.location === 'google_meet' ? 'Google Meet' : eventType.location_details}
                  </p>
                </div>
                <div className="pt-4 border-t border-gray-100">
                  <div className="text-sm font-medium text-gray-700">Hosted by</div>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                      {eventType.creator?.avatar ? (
                        <img 
                          src={`${apiUrl}/assets/uploads/users/avatars/${eventType.creator.avatar}`}
                          alt={`${eventType.creator.name} avatar`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-medium text-gray-600">
                          {eventType.creator?.name?.[0] || 'U'}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-600">{eventType.creator?.name || 'Unknown'}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Right: Event Info & Booking Form */}
        <div className="w-full md:w-1/3 lg:w-2/5 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Event Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-medium">Duration</h3>
                <p className="text-gray-700 mt-1">{eventType.duration} minutes</p>
              </div>
              <div>
                <h3 className="font-medium">Location</h3>
                <p className="text-gray-700 mt-1">
                  {eventType.location === 'google_meet' ? 'Google Meet' : eventType.location_details}
                </p>
              </div>
              {eventType.description && (
                <div>
                  <h3 className="font-medium">Description</h3>
                  <p className="text-gray-700 mt-1 overflow-y-auto break-words whitespace-pre-wrap">{eventType.description}</p>
                </div>
              )}
              <div>
                <h3 className="font-medium">Available Spots</h3>
                <p className="text-gray-700 mt-1">
                  {Math.max(0, (eventType.max_participants || 0) - bookings.length)} of {eventType.max_participants || 0} spots remaining
                </p>
                <div className="mt-2">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={cn(
                        "h-2 rounded-full transition-all duration-300",
                        (eventType.max_participants || 0) - bookings.length <= 2 
                          ? "bg-red-500" 
                          : (eventType.max_participants || 0) - bookings.length <= 5 
                            ? "bg-yellow-500" 
                            : "bg-blue-600"
                      )}
                      style={{ 
                        width: `${Math.max(0, (((eventType.max_participants || 0) - bookings.length) / (eventType.max_participants || 1)) * 100)}%` 
                      }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>{bookings.length} people already registered</span>
                    <span className={cn(
                      (eventType.max_participants || 0) - bookings.length <= 2 
                        ? "text-red-600 font-medium" 
                        : (eventType.max_participants || 0) - bookings.length <= 5 
                          ? "text-yellow-600 font-medium" 
                          : "text-blue-600 font-medium"
                    )}>
                      {Math.max(0, (eventType.max_participants || 0) - bookings.length)} spots left
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Warning message when event has started */}
              {eventType.scheduled_time && new Date() >= new Date(eventType.scheduled_time) && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <div className="flex items-center gap-2">
                    <span className="text-red-600">🚫</span>
                    <span className="text-sm text-red-700 font-medium">
                      Registration for this event has closed as the event has already started.
                    </span>
                  </div>
                </div>
              )}

              {/* Warning message when spots are running low */}
              {(eventType.max_participants || 0) - bookings.length <= 2 && !(eventType.scheduled_time ? new Date() >= new Date(eventType.scheduled_time) : false) && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <div className="flex items-center gap-2">
                    <span className="text-red-600">⚠️</span>
                    <span className="text-sm text-red-700 font-medium">
                      Only {(eventType.max_participants || 0) - bookings.length} spots left! Book now to secure your place.
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Booking Form */}
          <Card>
            <CardHeader>
              <CardTitle>Book This Event</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleButtonClick} className="space-y-4">
                <Input
                  label="Your Name"
                  name="booker_name"
                  value={formData.booker_name}
                  onChange={handleInputChange}
                  required
                  disabled={eventType.type === 'one_on_one' && (!selectedDate || (!selectedTime && !isCustomTime))}
                />
                <Input
                  label="Your Email"
                  name="booker_email"
                  type="email"
                  value={formData.booker_email}
                  onChange={handleInputChange}
                  required
                  disabled={eventType.type === 'one_on_one' && (!selectedDate || (!selectedTime && !isCustomTime))}
                />
                <Input
                  label="Your Phone Number"
                  name="booker_phone"
                  type="tel"
                  value={formData.booker_phone}
                  onChange={handleInputChange}
                  placeholder="+84 123 456 789"
                  required
                  disabled={eventType.type === 'one_on_one' && (!selectedDate || (!selectedTime && !isCustomTime))}
                />

                {/* Show selected date/time for one-on-one meetings */}
                {eventType.type === 'one_on_one' && selectedDate && (
                  <div className="text-sm text-gray-600">
                    Selected Date: {selectedDate.toLocaleDateString('vi-VN')}
                  </div>
                )}
                {eventType.type === 'one_on_one' && selectedTime && !isCustomTime && (
                  <div className="text-sm text-gray-600">
                    Selected Time: {selectedTime}
                  </div>
                )}

                {/* Show scheduled date/time for group meetings */}
                {eventType.type === 'group' && eventType.scheduled_time && (
                  <>
                    <div className="text-sm text-gray-600">
                      Scheduled Date: {eventType.scheduled_time.split('T')[0]}
                    </div>
                    <div className="text-sm text-gray-600">
                      Scheduled Time: {eventType.scheduled_time.split('T')[1].substring(0, 8)}
                    </div>
                  </>
                )}

                {/* Payment QR Code for paid events */}
                {eventType.is_paid && (
                  <PaymentQRCode
                    bankName={eventType.bank_name || ''}
                    bankAccountName={eventType.bank_account_name || ''}
                    bankAccountNumber={eventType.bank_account_number || ''}
                    amount={parseFloat(String(eventType.price || '0'))}
                    currency={eventType.currency || 'USD'}
                    eventName={eventType.name}
                    guestName={formData.booker_name}
                    guestEmail={formData.booker_email}
                    guestPhone={formData.booker_phone}
                    className="mt-4"
                  />
                )}


                <Button
                  type="submit"
                  className="w-full btn btn-primary"
                  disabled={
                    eventType.type === 'one_on_one' && (!selectedDate || (!selectedTime && !isCustomTime)) || 
                    isSubmitting || 
                    (eventType.type === 'group' && (eventType.max_participants || 0) - bookings.length <= 0) ||
                    (eventType.scheduled_time ? new Date() >= new Date(eventType.scheduled_time) : false) ||
                    eventType.status === false
                  }
                  isLoading={isSubmitting}
                >
                  {eventType.scheduled_time ? (new Date() >= new Date(eventType.scheduled_time)
                    ? 'Registration Closed'
                    : eventType.type === 'group' && (eventType.max_participants || 0) - bookings.length <= 0 
                      ? 'Event Full' 
                      : eventType.is_paid ? 'Confirm Payment Transfer' : 'Book Now')
                    : eventType.type === 'group' && (eventType.max_participants || 0) - bookings.length <= 0 
                      ? 'Event Full' 
                      : eventType.is_paid ? 'Confirm Payment Transfer' : 'Book Now'
                  }
                </Button>
                {error && (
                  <div className="text-red-500 text-sm mt-2">{error}</div>
                )}
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
      
      <Modal
        isOpen={modal.isOpen}
        onClose={handleCloseModal}
        title={modal.title}
        message={modal.message}
        type={modal.type}
      />

      {/* Confirmation Modal for Paid Events */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Confirm Booking</h3>
              <p className="text-gray-600 mb-6">
                Please confirm that you have completed the payment transfer. Your booking will be submitted and you will receive a confirmation email once the host approves your payment.
              </p>
              <div className="flex gap-3 justify-center">
                <Button
                  type="button"
                  onClick={handleConfirmBooking}
                  isLoading={isSubmitting}
                  className="px-6 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Confirming...' : 'Confirm Booking'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setConfirmModal({ isOpen: false })}
                  className="px-6 py-2 bg-gray-200 text-gray-800 hover:bg-gray-300 rounded-md font-medium transition-colors"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 