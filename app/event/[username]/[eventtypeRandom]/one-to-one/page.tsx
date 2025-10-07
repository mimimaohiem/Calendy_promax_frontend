'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { eventTypeApi, bookingApi } from '@/lib/api';
import { EventType, Booking } from '@/types/api';
import { Button, Input } from '@/components/common';
import { Loading } from '@/components/common';
import { cn } from '@/utils/cn';
import PaymentQRCode from '@/components/PaymentQRCode';

const daysOfWeek = [
  { label: 'Sun', value: 0 },
  { label: 'Mon', value: 1 },
  { label: 'Tue', value: 2 },
  { label: 'Wed', value: 3 },
  { label: 'Thu', value: 4 },
  { label: 'Fri', value: 5 },
  { label: 'Sat', value: 6 },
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
      

    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl p-6 max-w-md w-full mx-4">
        <div className={cn(
          "text-xl font-semibold mb-4",
          type === 'success' ? 'text-green-600' : 'text-red-600'
        )}>
          {title}
        </div>
        <div className="text-gray-600 mb-6">{message}</div>
        <div className="flex justify-end">
          <Button
            variant={type === 'success' ? 'secondary' : 'secondary'}
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};

const timeToMinutes = (timeString: string) => {
  const [hours, minutes] = timeString.split(':').map(Number);
  return hours * 60 + minutes;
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
      weekly: (eventType.availability_rules && eventType.availability_rules.weekly
        ? eventType.availability_rules.weekly
        : []
      ).map(day => {
        const ranges = typeof day.ranges === 'string' ? JSON.parse(day.ranges || '[]') : day.ranges;
        return {
          ...day,
          ranges,
          day: typeof day.day === 'string' ? parseInt(day.day) : day.day,
          available: typeof day.available === 'string' ? day.available === 'true' : day.available
        };
      })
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

      while (rangeStartMinutes + eventType.duration <= rangeEndMinutes) {
        const slotStart = minutesToTime(rangeStartMinutes);
        const slotEnd = minutesToTime(rangeStartMinutes + eventType.duration);

        const isAvailable = !bookedTimes.has(slotStart) && 
          (selectedDateString !== currentDateString || rangeStartMinutes >= gracePeriodMinutes);

        slots.push({
          start: slotStart,
          end: slotEnd,
          isAvailable
        });

        rangeStartMinutes += eventType.duration;
      }
    });

    setAvailableTimeSlots(slots);
  };

  const calculateEndTime = (startTime: string) => {
    if (!eventType) return '';
    const [hours, minutes] = startTime.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(hours, minutes, 0);
    const endDate = new Date(startDate.getTime() + eventType.duration * 60000);
    return endDate.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatTimezone = (timezone: string) => {
    try {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        timeZoneName: 'short'
      });
      return formatter.resolvedOptions().timeZone;
    } catch (error) {
      return timezone;
    }
  };

  const isDayAvailable = (day: number, dayOfWeek: number, date: Date) => {
    if (!eventType) return false;

    const parsedAvailabilityRules = {
      ...eventType.availability_rules,
      weekly: (eventType.availability_rules && eventType.availability_rules.weekly
        ? eventType.availability_rules.weekly
        : []
      ).map(day => {
        const ranges = typeof day.ranges === 'string' ? JSON.parse(day.ranges || '[]') : day.ranges;
        return {
          ...day,
          ranges,
          day: typeof day.day === 'string' ? parseInt(day.day) : day.day,
          available: typeof day.available === 'string' ? day.available === 'true' : day.available
        };
      })
    };

    const formatter = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: parsedAvailabilityRules.timezone
    });

    const dateString = formatter.format(date);

    // Check if it's a holiday
    if (parsedAvailabilityRules.holidays?.some(holiday => holiday.date === dateString)) {
      return false;
    }

    // Check if there's a date-specific rule
    const dateSpecific = parsedAvailabilityRules.date_specific?.find(d => d.date === dateString);
    if (dateSpecific) {
      return dateSpecific.ranges.length > 0;
    }

    // Check weekly availability
    const weeklyDay = parsedAvailabilityRules.weekly.find(w => w.day === dayOfWeek);
    return weeklyDay?.available && weeklyDay.ranges.length > 0;
  };

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    setSelectedTime(null);
    setIsCustomTime(false);
    setFormData(prev => ({
      ...prev,
      selected_date: date.toLocaleDateString('en-CA'),
      selected_time: '',
      custom_start_time: ''
    }));
  };

  const handleTimeSelect = (timeSlot: TimeSlot) => {
    setSelectedTime(timeSlot.start);
    setIsCustomTime(false);
    setFormData(prev => ({
      ...prev,
      selected_time: timeSlot.start,
      custom_start_time: ''
    }));
  };

  const handleCustomTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = e.target.value;
    setSelectedTime(time);
    setIsCustomTime(true);
    setFormData(prev => ({
      ...prev,
      selected_time: '',
      custom_start_time: time
    }));
  };

  const isCustomTimeAvailable = (time: string) => {
    if (!eventType || !selectedDate) return false;
    const [hours, minutes] = time.split(':').map(Number);
    const startMinutes = hours * 60 + minutes;
    const endMinutes = startMinutes + eventType.duration;
    return availableTimeSlots.some(slot => {
      const slotStart = timeToMinutes(slot.start);
      const slotEnd = timeToMinutes(slot.end);
      return startMinutes >= slotStart && endMinutes <= slotEnd;
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleButtonClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventType || !selectedDate) return;

    // Check if the selected date/time has already passed
    const selectedDateTime = new Date(`${selectedDate.toLocaleDateString('en-CA')}T${isCustomTime ? formData.custom_start_time : formData.selected_time}`);
    const now = new Date();
    
    if (now >= selectedDateTime) {
      setModal({
        isOpen: true,
        title: 'Booking Not Available',
        message: 'You cannot book a time slot that has already passed.',
        type: 'error'
      });
      return;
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
    if (!eventType || !selectedDate) return;

    // Check if the selected date/time has already passed
    const selectedDateTime = new Date(`${selectedDate.toLocaleDateString('en-CA')}T${isCustomTime ? formData.custom_start_time : formData.selected_time}`);
    const now = new Date();
    
    if (now >= selectedDateTime) {
      setModal({
        isOpen: true,
        title: 'Booking Not Available',
        message: 'You cannot book a time slot that has already passed.',
        type: 'error'
      });
      return;
    }

    setIsSubmitting(true);
    setError('');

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
         if (eventType.is_paid) {
           setModal({
             isOpen: true,
             title: 'Booking Submitted',
             message: 'Your booking has been submitted. Please wait for the host to confirm your payment. You will receive a confirmation email once approved.',
             type: 'success'
           });
         } else {
           setModal({
             isOpen: true,
             title: 'Booking Confirmed',
             message: 'Your booking has been confirmed. You will receive a confirmation email shortly.',
             type: 'success'
           });
         }
       } else {
        setModal({
          isOpen: true,
          title: 'Booking Failed',
          message: res.message || 'Failed to create booking',
          type: 'error'
        });
      }
    } catch (error: any) {
      setModal({
        isOpen: true,
        title: 'Booking Failed',
        message: error.response?.data?.message || 'An error occurred',
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseModal = () => {
    setModal(prev => ({ ...prev, isOpen: false }));
    if (modal.type === 'success') {
      router.push('/');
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
      return newDate;
    });
  };

  const handleNextMonth = () => {
    setCurrentMonth(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + 1);
      return newDate;
    });
  };

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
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
      </div>
    );
  }

  if (!eventType) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-4 sm:py-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-gray-200">
            <div className="flex items-center space-x-4">
              <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-full overflow-hidden bg-[#00223E]/10 flex items-center justify-center text-[#00223E] font-medium text-lg sm:text-xl">
                {eventType.creator?.avatar ? (
                  <img
                    src={`${apiUrl}/assets/uploads/users/avatars/${eventType.creator.avatar}`}
                    alt={eventType.creator.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  eventType.creator?.name.charAt(0).toUpperCase()
                )}
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{eventType.title}</h1>
                <p className="text-sm sm:text-base text-gray-600">{eventType.creator?.name}</p>
              </div>
            </div>

            <div className="mt-4 sm:mt-6 space-y-3 sm:space-y-4">
              <div className="flex items-center gap-2 text-sm sm:text-base text-gray-600">
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{eventType.duration} minutes</span>
              </div>

              <div className="flex items-center gap-2 text-sm sm:text-base text-gray-600">
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>
                  {eventType.location === 'google_meet' ? 'Google Meet' : 
                   eventType.location === 'offline' ? 'Offline Meeting' :
                   eventType.location}
                </span>
              </div>

              {eventType.description && (
                <div className="text-sm sm:text-base text-gray-600">
                  <p className="whitespace-pre-wrap">{eventType.description}</p>
                </div>
              )}

              {eventType?.banner && (
                <div className="mt-3 sm:mt-4 flex justify-center">
                  <div className="w-full md:w-auto md:max-w-sm">
                    <img 
                      src={`${apiUrl}/assets/uploads/event-types/${eventType.banner}`}
                      alt="Event banner"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="p-4 sm:p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
              {/* Calendar */}
              <div>
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <h2 className="text-base sm:text-lg font-semibold text-gray-900">Select a Date & Time</h2>
                  <div className="text-xs sm:text-sm text-gray-500">
                    {formatTimezone(eventType.availability_rules.timezone)}
                  </div>
                </div>

                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                  <div className="flex items-center justify-between p-3 sm:p-4 border-b border-gray-200">
                    <button
                      onClick={handlePrevMonth}
                      className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg transition-colors duration-150"
                    >
                      <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <div className="text-base sm:text-lg font-semibold text-gray-900">
                      {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
                    </div>
                    <button
                      onClick={handleNextMonth}
                      className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg transition-colors duration-150"
                    >
                      <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-px bg-gray-200">
                    {daysOfWeek.map(day => (
                      <div
                        key={day.value}
                        className="bg-gray-50 p-1.5 sm:p-2 text-center text-xs sm:text-sm font-medium text-gray-500"
                      >
                        {day.label}
                      </div>
                    ))}

                    {Array.from({ length: getFirstDayOfMonth(currentMonth) }).map((_, index) => (
                      <div key={`empty-${index}`} className="bg-white" />
                    ))}

                    {Array.from({ length: getDaysInMonth(currentMonth) }).map((_, index) => {
                      const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), index + 1);
                      const isAvailable = isDayAvailable(index + 1, date.getDay(), date);
                      const isSelected = selectedDate?.toDateString() === date.toDateString();

                      return (
                        <button
                          key={index}
                          onClick={() => isAvailable && handleDateSelect(date)}
                          disabled={!isAvailable}
                          className={cn(
                            "p-1.5 sm:p-2 text-center text-xs sm:text-sm transition-colors duration-150",
                            isAvailable
                              ? "hover:bg-gray-50 cursor-pointer"
                              : "text-gray-300 cursor-not-allowed",
                            isSelected && "bg-[#00223E] text-white hover:bg-[#00223E]"
                          )}
                        >
                          {index + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Time Slots */}
                {selectedDate && (
                  <div className="mt-4 sm:mt-6">
                    <h3 className="text-xs sm:text-sm font-medium text-gray-900 mb-2 sm:mb-3">
                      Available Times for {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2">
                      {isLoadingTimes ? (
                        Array.from({ length: 6 }).map((_, index) => (
                          <LoadingTimeSlot key={index} />
                        ))
                      ) : availableTimeSlots.length > 0 ? (
                        availableTimeSlots.map((slot, index) => (
                          <button
                            key={index}
                            onClick={() => handleTimeSelect(slot)}
                            disabled={!slot.isAvailable}
                            className={cn(
                              "p-1.5 sm:p-2 text-xs sm:text-sm rounded-lg border transition-colors duration-150",
                              slot.isAvailable
                                ? "border-gray-200 hover:border-[#00223E] hover:bg-[#00223E]/5"
                                : "border-gray-100 bg-gray-50 text-gray-400 cursor-not-allowed",
                              selectedTime === slot.start && "border-[#00223E] bg-[#00223E]/5 text-[#00223E]"
                            )}
                          >
                            {`${slot.start} - ${slot.end}`}
                          </button>
                        ))
                      ) : (
                        <div className="col-span-full text-center py-3 sm:py-4 text-xs sm:text-sm text-gray-500">
                          No available times for this date
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Booking Form */}
              <div>
                <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
                  <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-4 sm:mb-6">Enter Details</h2>
                  <form onSubmit={handleButtonClick} className="space-y-4 sm:space-y-6">
                    <div>
                      <label htmlFor="booker_name" className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                        Name
                      </label>
                      <Input
                        type="text"
                        id="booker_name"
                        name="booker_name"
                        value={formData.booker_name}
                        onChange={handleInputChange}
                        placeholder="Your name"
                        required
                        className="input text-sm sm:text-base"
                      />
                    </div>

                    <div>
                      <label htmlFor="booker_email" className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <Input
                        type="email"
                        id="booker_email"
                        name="booker_email"
                        value={formData.booker_email}
                        onChange={handleInputChange}
                        placeholder="your@email.com"
                        required
                        className="input text-sm sm:text-base"
                      />
                    </div>

                    <div>
                      <label htmlFor="booker_phone" className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                        Phone Number
                      </label>
                      <Input
                        type="tel"
                        id="booker_phone"
                        name="booker_phone"
                        value={formData.booker_phone}
                        onChange={handleInputChange}
                        placeholder="+84 123 456 789"
                        required
                        className="input text-sm sm:text-base"
                      />
                    </div>

                    {selectedDate && selectedTime && (
                      <div className="rounded-lg bg-gray-50 p-3 sm:p-4">
                        <div className="text-xs sm:text-sm text-gray-600 mb-1.5 sm:mb-2">Selected Time</div>
                        <div className="text-sm sm:text-base font-medium text-gray-900">
                          {selectedDate.toLocaleDateString('en-US', {
                            weekday: 'long',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </div>
                        <div className="text-sm sm:text-base font-medium text-gray-900">
                          {new Date(`2000-01-01T${selectedTime}`).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true
                          })} - {calculateEndTime(selectedTime)}
                        </div>
                      </div>
                    )}

                    {/* Payment QR Code for paid events */}
                    {eventType.is_paid && selectedDate && selectedTime && (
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
                      className="btn btn-primary w-full text-sm sm:text-base"
                      disabled={!selectedDate || !selectedTime || isSubmitting}
                    >
                      {isSubmitting ? 'Confirming...' : 
                        eventType.is_paid ? 'Confirm Payment Transfer' : 'Book Now'
                      }
                    </Button>
                  </form>
                </div>
              </div>
            </div>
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
                  variant="secondary"
                  onClick={() => setConfirmModal({ isOpen: false })}
                  className="px-6 py-2 bg-gray-200 text-gray-800 hover:bg-gray-300 rounded-md font-medium transition-colors"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmBooking}
                  isLoading={isSubmitting}
                  className="px-6 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Confirming...' : 'Confirm Booking'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 