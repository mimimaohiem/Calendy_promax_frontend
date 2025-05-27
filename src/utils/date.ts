import { format, parse, addMinutes, isWithinInterval, startOfDay, endOfDay } from 'date-fns';

export const formatTime = (time: string): string => {
  return format(parse(time, 'HH:mm', new Date()), 'h:mm a');
};

export const formatDate = (date: Date): string => {
  return format(date, 'MMMM d, yyyy');
};

export const getTimeSlots = (
  startTime: string,
  endTime: string,
  duration: number,
  bookedSlots: string[] = []
): string[] => {
  const slots: string[] = [];
  let currentTime = parse(startTime, 'HH:mm', new Date());
  const end = parse(endTime, 'HH:mm', new Date());

  while (currentTime < end) {
    const slot = format(currentTime, 'HH:mm');
    if (!bookedSlots.includes(slot)) {
      slots.push(slot);
    }
    currentTime = addMinutes(currentTime, duration);
  }

  return slots;
};

export const isTimeSlotAvailable = (
  date: Date,
  time: string,
  availability: { startTime: string; endTime: string; days: number[] },
  bookings: { selectedDate: string; selectedTime: string }[]
): boolean => {
  // Check if the day is available
  if (!availability.days.includes(date.getDay())) {
    return false;
  }

  // Check if the time is within availability
  const slotTime = parse(time, 'HH:mm', date);
  const startTime = parse(availability.startTime, 'HH:mm', date);
  const endTime = parse(availability.endTime, 'HH:mm', date);

  if (!isWithinInterval(slotTime, { start: startTime, end: endTime })) {
    return false;
  }

  // Check if the slot is already booked
  const isBooked = bookings.some(
    (booking) =>
      booking.selectedDate === format(date, 'yyyy-MM-dd') &&
      booking.selectedTime === time
  );

  return !isBooked;
};

export const getAvailableDates = (
  startDate: Date,
  endDate: Date,
  availability: { days: number[] }
): Date[] => {
  const dates: Date[] = [];
  let currentDate = startOfDay(startDate);
  const lastDate = endOfDay(endDate);

  while (currentDate <= lastDate) {
    if (availability.days.includes(currentDate.getDay())) {
      dates.push(new Date(currentDate));
    }
    currentDate = addMinutes(currentDate, 24 * 60); // Add one day
  }

  return dates;
}; 