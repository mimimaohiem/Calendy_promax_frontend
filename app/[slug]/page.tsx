"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, Loading, Button, Input } from "@/components/common";
import { cn } from "@/utils/cn";
import { liblinkApi, bookingApi } from "@/lib/api";
import PaymentQRCode from "@/components/PaymentQRCode";

export default function LiblinkPublicPage() {
  const { slug } = useParams();
  const [liblink, setLiblink] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [availability, setAvailability] = useState<any>(null);
  const [groupEvents, setGroupEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [oneToOneEvent, setOneToOneEvent] = useState<any>(null);
  const [oneToOneAvailability, setOneToOneAvailability] = useState<any>(null);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || "http://localhost";

  // Inline booking states
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [timeSlots, setTimeSlots] = useState<{ start: string; end: string; isAvailable: boolean }[]>([]);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isLoadingTimes, setIsLoadingTimes] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingForm, setBookingForm] = useState({
    booker_name: "",
    booker_email: "",
    booker_phone: "",
  });
  const [bookingStep, setBookingStep] = useState<'time' | 'info' | 'payment'>('time');
  const [createdBooking, setCreatedBooking] = useState<any>(null);

  const timeToMinutes = (timeString: string) => {
    const [h, m] = timeString.split(":").map(Number);
    return h * 60 + m;
  };
  const minutesToTime = (total: number) => {
    const h = Math.floor(total / 60).toString().padStart(2, '0');
    const m = (total % 60).toString().padStart(2, '0');
    return `${h}:${m}`;
  };

  const coerceRangesToArray = (input: any): Array<{ start: string; end: string }> => {
    if (!input) return [];
    if (Array.isArray(input)) return input as Array<{ start: string; end: string }>;
    if (typeof input === 'string') {
      try {
        const parsed = JSON.parse(input);
        if (Array.isArray(parsed)) return parsed as Array<{ start: string; end: string }>;
        if (parsed && typeof parsed === 'object') return [parsed as { start: string; end: string }];
        return [];
      } catch {
        return [];
      }
    }
    if (typeof input === 'object') return [input as { start: string; end: string }];
    return [];
  };

  const calculateEndTime = (startTime: string) => {
    const duration = (oneToOneEvent?.duration as number) || 30;
    const [hours, minutes] = startTime.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(hours, minutes, 0, 0);
    const endDate = new Date(startDate.getTime() + duration * 60000);
    return endDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const handleSelectDate = async (date: Date) => {
    if (!oneToOneEvent) return;
    setSelectedDate(date);
    setSelectedTime(null);
    setBookingError("");
    await loadTimeSlots(date);
    setBookingStep('time');
    setIsBookingModalOpen(true);
  };

  const loadTimeSlots = async (date: Date) => {
    if (!oneToOneEvent) return;
    try {
      setIsLoadingTimes(true);

      // Resolve timezone-aware date string
      const avail = oneToOneAvailability || availability;
      const eventTimezone = avail?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
      const tzFormatter = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: eventTimezone });
      const selectedDateString = tzFormatter.format(date);

      // Fetch existing bookings for that date
      const res = await bookingApi.getByEventTypeAndDate(oneToOneEvent.id, selectedDateString);
      const existing = new Set((res.status === 'success' && res.data ? res.data : []).map((b: any) => (b.selected_time || '').substring(0,5)));

      // Determine applicable ranges by availability_rules (holidays -> no slots; date_specific overrides weekly)
      const isHoliday = Array.isArray(avail?.holidays) && avail.holidays.some((h: any) => h?.date === selectedDateString);
      let timeRanges: Array<{ start: string; end: string }> = [];
      if (!isHoliday) {
        const dateSpecific = Array.isArray(avail?.date_specific) ? avail.date_specific.find((d: any) => d?.date === selectedDateString) : null;
        // Compute weekday in event timezone
        const tzDate = new Date(date.toLocaleString('en-US', { timeZone: eventTimezone }));
        const dayOfWeek = tzDate.getDay();
        const weekly = Array.isArray(avail?.weekly) ? avail.weekly : [];
        const weeklyDay = weekly.find((w: any) => (typeof w?.day === 'string' ? parseInt(w.day) : w?.day) === dayOfWeek);

        if (dateSpecific) {
          // If date-specific is available but no ranges provided → fallback to weekly ranges or full day
          const dsAvailable = typeof dateSpecific.available === 'string' ? dateSpecific.available === 'true' : !!dateSpecific.available;
          if (dsAvailable) {
            if (Array.isArray(dateSpecific.ranges) && dateSpecific.ranges.length > 0) {
              timeRanges = dateSpecific.ranges;
            } else if (weeklyDay?.ranges?.length) {
              timeRanges = weeklyDay.ranges;
            } else {
              timeRanges = [{ start: '00:00', end: '23:59' }];
            }
          }
        } else if (weeklyDay?.available) {
          timeRanges = weeklyDay.ranges as any;
        }
      }

      // Normalize ranges from any form into array of {start,end}
      const normalizedRanges = coerceRangesToArray(timeRanges).filter((r) => r && r.start && r.end);

      // Build slots at event duration granularity, and filter past slots if selected date is today in event TZ
      const slots: { start: string; end: string; isAvailable: boolean }[] = [];
      const duration = (oneToOneEvent?.duration as number) || 30;
      // compute "now" minutes in event timezone if same date
      const now = new Date();
      const nowInTz = new Date(now.toLocaleString('en-US', { timeZone: eventTimezone }));
      const todayStringInTz = tzFormatter.format(nowInTz);
      const isTodayInTz = selectedDateString === todayStringInTz;
      const nowMinutesInTz = nowInTz.getHours() * 60 + nowInTz.getMinutes();

      normalizedRanges.forEach((r: any) => {
        let startMin = timeToMinutes(r.start);
        const endMin = timeToMinutes(r.end);
        while (startMin + duration <= endMin) {
          // skip past slots for current day in event timezone with 5 minutes grace
          if (isTodayInTz && startMin < nowMinutesInTz + 5) {
            startMin += duration;
            continue;
          }
          const startStr = minutesToTime(startMin);
          const endStr = minutesToTime(startMin + duration);
          const isAvailable = !existing.has(startStr);
          slots.push({ start: startStr, end: endStr, isAvailable });
          startMin += duration;
        }
      });
      setTimeSlots(slots);
    } catch (e) {
      setTimeSlots([]);
    } finally {
      setIsLoadingTimes(false);
    }
  };

  const handleBookingInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setBookingForm(prev => ({ ...prev, [name]: value }));
  };

  const handleInfoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Validate form
    if (!bookingForm.booker_name || !bookingForm.booker_email || !bookingForm.booker_phone) {
      setBookingError('Please fill all fields');
      return;
    }

    // If event is paid, go to payment step
    if (oneToOneEvent?.is_paid) {
      setBookingStep('payment');
    } else {
      // For free events, create booking immediately
      submitInlineBooking();
    }
  };

  const submitInlineBooking = async () => {
    if (!oneToOneEvent || !selectedDate || !selectedTime) return;

    // Block booking if event is inactive
    if (oneToOneEvent.status === false) {
      setBookingError('This event is inactive and not available for booking.');
      return;
    }

    // Prevent booking past time
    const dt = new Date(`${selectedDate.toLocaleDateString('en-CA')}T${selectedTime}`);
    if (new Date() >= dt) {
      setBookingError('Time slot has already passed.');
      return;
    }

    try {
      setBookingSubmitting(true);
      setBookingError("");
      const payload = {
        event_type_id: oneToOneEvent.id,
        booker_name: bookingForm.booker_name,
        booker_email: bookingForm.booker_email,
        booker_phone: bookingForm.booker_phone,
        selected_date: selectedDate.toLocaleDateString('en-CA'),
        selected_time: selectedTime,
      };
      const res = await bookingApi.create(payload);
      if (res.status === 'success') {
        setCreatedBooking(res.data);
        // For free events, close modal
        if (!oneToOneEvent.is_paid) {
          setIsBookingModalOpen(false);
          // Reset form
          setBookingForm({ booker_name: "", booker_email: "", booker_phone: "" });
          setSelectedDate(null);
          setSelectedTime(null);
          setBookingStep('time');
        }
      } else {
        setBookingError(res.message || 'Booking failed.');
      }
    } catch (err: any) {
      setBookingError(err?.response?.data?.message || 'Booking failed.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  useEffect(() => {
    fetchLiblink();
  }, [slug]);

  const fetchLiblink = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await liblinkApi.getLiblinkPublic(slug as string);
      if (data.status === "success" && data.data) {
        setLiblink(data.data.liblink);
        setUser(data.data.user);
        setAvailability(data.data.availability);
        setGroupEvents(data.data.group_events || []);
        setOneToOneEvent(data.data.one_to_one_event || null);
        setOneToOneAvailability(data.data.one_to_one_availability || null);
      } else {
        setError("Not found");
      }
    } catch (e) {
      setError("Not found");
    } finally {
      setLoading(false);
    }
  };

  // Calendar logic (reuse from dashboard)
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const daysOfWeek = [
    { label: 'Sun', value: 0 },
    { label: 'Mon', value: 1 },
    { label: 'Tue', value: 2 },
    { label: 'Wed', value: 3 },
    { label: 'Thu', value: 4 },
    { label: 'Fri', value: 5 },
    { label: 'Sat', value: 6 },
  ];
  function getDaysInMonth(date: Date) {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  }
  function getFirstDayOfMonth(date: Date) {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  }
  function handlePrevMonth() {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  }
  function handleNextMonth() {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  }
  function isDayAvailable(day: number, dayOfWeek: number, date: Date, avail: any) {
    if (!avail || !Array.isArray(avail.weekly)) return false;
    const eventTimezone = avail?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
    const formatter = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: eventTimezone });
    const dateString = formatter.format(date);

    // Lock (disable) past days in event timezone
    const nowInTz = new Date(new Date().toLocaleString('en-US', { timeZone: eventTimezone }));
    const todayStringInTz = formatter.format(nowInTz);
    if (dateString < todayStringInTz) return false;
    if (Array.isArray(avail.holidays) && avail.holidays.some((h: any) => h?.date === dateString)) return false;
    const dateSpecific = Array.isArray(avail.date_specific) ? avail.date_specific.find((d: any) => d?.date === dateString) : null;
    if (dateSpecific) {
      const dsAvail = typeof dateSpecific.available === 'string' ? dateSpecific.available === 'true' : !!dateSpecific.available;
      return dsAvail;
    }
    const weekly = avail.weekly.map((w: any) => ({
      day: typeof w?.day === 'string' ? parseInt(w.day) : w?.day,
      available: typeof w?.available === 'string' ? w.available === 'true' : !!w?.available,
    }));
    // Resolve weekday in event timezone
    const dayOfWeekTZ = new Date(date.toLocaleString('en-US', { timeZone: eventTimezone })).getDay();
    const weeklyDay = weekly.find((w: any) => w.day === dayOfWeekTZ);
    return weeklyDay?.available || false;
  }
  function renderCalendar(avail: any) {
    const daysInMonth = getDaysInMonth(currentMonth);
    const firstDayOfMonth = getFirstDayOfMonth(currentMonth);
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`empty-${i}`} className="w-8 h-8"></div>);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
      const dayOfWeek = date.getDay();
      const available = isDayAvailable(day, dayOfWeek, date, avail);
      days.push(
        <button
          type="button"
          onClick={() => available && oneToOneEvent && handleSelectDate(date)}
          key={day}
          className={cn(
            'w-8 h-8 flex items-center justify-center rounded-full',
            available ? 'bg-blue-100 text-blue-700 font-semibold hover:bg-blue-200' : 'text-gray-400 cursor-not-allowed'
          )}
          disabled={!available || !oneToOneEvent}
          aria-label={`Select ${date.toDateString()}`}
        >
          {day}
        </button>
      );
    }
    return days;
  }

  if (loading) return <Loading size="lg" className="my-16" />;
  if (error || !user || !liblink) return <div className="p-8 text-center text-red-500">{error || "Not found"}</div>;

  // Chuẩn bị dữ liệu event group đã chọn (giống dashboard/liblink)
  const selectedGroupEventDetails = groupEvents;
  const about = liblink.about;
  const previewData = { ...liblink };
  const template = liblink.template || 1;

  return (
      

    <div
      className="w-full min-h-screen flex flex-col items-center justify-center py-8 px-2"
      style={{
        background: 'url(/images/background_dashboard.png) center/cover no-repeat',
      }}
    >
      {/* Template 1: Classic */}
      {template === 1 && (
        <div className="w-full max-w-2xl">
          <div className="p-6 rounded-xl shadow-md bg-white">
        <div className="flex items-center gap-6 mb-6">
              {user?.avatar ? (
            <img
              src={`${apiUrl}/assets/uploads/users/avatars/${user.avatar}`}
              alt={user.name}
              className="w-24 h-24 rounded-full object-cover border"
            />
          ) : (
                user?.name.charAt(0).toUpperCase()
          )}
          <div>
            <h2 className="text-2xl font-bold">{user.name}</h2>
                <div className="text-base text-gray-600">{user.jobs || "No job info"}</div>
            <div className="flex gap-3 mt-2">
                  {previewData.social_links?.twitter && (
                    <a href={previewData.social_links.twitter} target="_blank" rel="noopener noreferrer">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M22.46 6c-.77.35-1.6.59-2.47.7a4.3 4.3 0 001.88-2.37 8.59 8.59 0 01-2.72 1.04A4.28 4.28 0 0016.11 4c-2.37 0-4.29 1.92-4.29 4.29 0 .34.04.67.1.99C7.69 9.13 4.07 7.38 1.64 4.7c-.37.64-.58 1.38-.58 2.17 0 1.5.76 2.82 1.92 3.6-.7-.02-1.36-.21-1.94-.53v.05c0 2.1 1.5 3.85 3.5 4.25-.36.1-.74.16-1.13.16-.28 0-.54-.03-.8-.08.54 1.7 2.1 2.94 3.95 2.97A8.6 8.6 0 012 19.54c-.29 0-.57-.02-.85-.05A12.13 12.13 0 007.29 21c7.55 0 11.68-6.26 11.68-11.68 0-.18-.01-.36-.02-.54A8.18 8.18 0 0024 4.59a8.36 8.36 0 01-2.54.7z" /></svg>
                </a>
              )}
                  {previewData.social_links?.linkedin && (
                    <a href={previewData.social_links.linkedin} target="_blank" rel="noopener noreferrer">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.76 0-5 2.24-5 5v14c0 2.76 2.24 5 5 5h14c2.76 0 5-2.24 5-5v-14c0-2.76-2.24-5-5-5zm-11 19h-3v-10h3v10zm-1.5-11.28c-.97 0-1.75-.79-1.75-1.75s.78-1.75 1.75-1.75 1.75.79 1.75 1.75-.78 1.75-1.75 1.75zm15.5 11.28h-3v-5.6c0-1.34-.03-3.07-1.87-3.07-1.87 0-2.16 1.46-2.16 2.97v5.7h-3v-10h2.88v1.36h.04c.4-.75 1.38-1.54 2.84-1.54 3.04 0 3.6 2 3.6 4.59v5.59z" /></svg>
                </a>
              )}
                  {previewData.social_links?.website && (
                    <a href={previewData.social_links.website} target="_blank" rel="noopener noreferrer">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z" /></svg>
                </a>
              )}
                  {previewData.social_links?.instagram && (
                    <a href={previewData.social_links.instagram} target="_blank" rel="noopener noreferrer">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M7.75 2h8.5A5.75 5.75 0 0122 7.75v8.5A5.75 5.75 0 0116.25 22h-8.5A5.75 5.75 0 012 16.25v-8.5A5.75 5.75 0 017.75 2zm0 1.5A4.25 4.25 0 003.5 7.75v8.5A4.25 4.25 0 007.75 20.5h8.5a4.25 4.25 0 004.25-4.25v-8.5A4.25 4.25 0 0016.25 3.5h-8.5zm4.25 2.25a5.25 5.25 0 110 10.5 5.25 5.25 0 010-10.5zm0 1.5a3.75 3.75 0 100 7.5 3.75 3.75 0 000-7.5zm5.25.75a1 1 0 110 2 1 1 0 010-2z"/></svg>
                    </a>
                  )}
                  {previewData.social_links?.facebook && (
                    <a href={previewData.social_links.facebook} target="_blank" rel="noopener noreferrer">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M22 12c0-5.522-4.477-10-10-10S2 6.478 2 12c0 4.991 3.657 9.128 8.438 9.877v-6.987h-2.54v-2.89h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.242 0-1.632.771-1.632 1.562v1.875h2.773l-.443 2.89h-2.33v6.987C18.343 21.128 22 16.991 22 12z"/></svg>
                    </a>
                  )}
            </div>
          </div>
        </div>
        <div className="mb-6">
          <h3 className="font-semibold text-lg mb-2">About</h3>
              <div className="text-base text-gray-600 whitespace-pre-line break-words overflow-wrap-anywhere">{about || "No about info yet."}</div>
        </div>
          <div className="mb-6">
            <h3 className="font-semibold text-lg mb-2">Upcoming Events</h3>
              {selectedGroupEventDetails.length > 0 ? (
                <ul className="space-y-3">
                  {selectedGroupEventDetails.map((event: any) => (
                    <li key={event.id}>
                      <a
                        href={`/event/${event.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full rounded-xl border bg-white/80 p-4 shadow flex flex-col items-start transition hover:bg-blue-100 focus:outline-none"
                      >
                        <div className="font-semibold text-lg text-blue-800">{event.name}</div>
                        {event.description && <div className="text-gray-600 mb-1">{event.description}</div>}
                        <div className="text-sm text-gray-700 flex flex-wrap gap-2">
                          <span>⏱ {event.duration || '--'} minutes</span>
                          <span>Location: {event.location === 'google_meet' ? 'Google Meet' : event.location_details}</span>
                          {event.max_participants && <span>Max: {event.max_participants}</span>}
                          {event.scheduled_time && <span>📅 {new Date(event.scheduled_time).toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>}
                        </div>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-gray-400">No events selected.</div>
              )}
            </div>
        <div className="mb-6">
          <h3 className="font-semibold text-lg mb-2">Schedule</h3>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-700 font-semibold">
                {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </span>
              <div className="flex gap-2">
                <button onClick={handlePrevMonth} className="text-gray-400 hover:text-gray-600">&lt;</button>
                <button onClick={handleNextMonth} className="text-gray-400 hover:text-gray-600">&gt;</button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 text-xs text-gray-500 mb-2">
              {daysOfWeek.map(day => (
                <span key={day.value}>{day.label}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 text-sm">
              {renderCalendar(oneToOneAvailability || availability)}
            </div>
            <div className="mt-4 text-xs text-gray-500 text-center">
              Available days are highlighted in blue
            </div>
            {/* Removed under-calendar time slots for Template 1; times are shown in popup only */}
            {/* Removed external Book a meeting link as inline booking is supported */}
          </div>
        </div>
          </div>
        </div>
      )}
      {/* Template 2: Profolio style */}
      {template === 2 && (
        <div className="relative w-full max-w-2xl flex flex-col items-center text-center min-h-[500px] py-8 px-2 rounded-2xl overflow-hidden shadow-lg bg-white/80">
          <div className="absolute inset-0 pointer-events-none select-none z-0" style={{background: 'linear-gradient(to bottom, #dbeafe99 0%, #fff 100%), url(/images/background_web_primary.jpg) center/cover', opacity: 0.7, borderRadius: '1rem'}} />
          <div className="relative z-10 flex flex-col items-center gap-2 w-full">
            <div className="rounded-full bg-white shadow-lg p-2 mb-2">
              {user?.avatar ? (
                <img src={`${apiUrl}/assets/uploads/users/avatars/${user.avatar}`} alt={user.name} className="w-24 h-24 rounded-full object-cover" />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center text-4xl font-bold text-gray-500">{user?.name?.charAt(0).toUpperCase()}</div>
              )}
            </div>
            <div className="text-2xl font-bold text-blue-900">{user?.name}</div>
            <div className="text-base text-gray-600 mb-2 break-words overflow-wrap-anywhere">{about || "From profolio with love 💖"}</div>
            <div className="flex flex-wrap gap-2 justify-center mb-2">
              {previewData.social_links?.instagram && (
                <a href={previewData.social_links.instagram} target="_blank" rel="noopener noreferrer" className="inline-block"><img src="/images/insta-gradient.png" alt="Instagram" className="w-10 h-10 rounded-lg" /></a>
              )}
              {previewData.social_links?.facebook && (
                <a href={previewData.social_links.facebook} target="_blank" rel="noopener noreferrer" className="inline-block"><img src="/images/fb-gradient.png" alt="Facebook" className="w-10 h-10 rounded-lg" /></a>
              )}
              {previewData.social_links?.twitter && (
                <a href={previewData.social_links.twitter} target="_blank" rel="noopener noreferrer" className="inline-block"><img src="/images/twitter-gradient.svg" alt="Twitter" className="w-10 h-10 rounded-lg" /></a>
              )}
              {previewData.social_links?.linkedin && (
                <a href={previewData.social_links.linkedin} target="_blank" rel="noopener noreferrer" className="inline-block"><img src="/images/LinkedIn_icon.svg.png" alt="LinkedIn" className="w-10 h-10 rounded-lg" /></a>
              )}
              {previewData.social_links?.website && (
                <a href={previewData.social_links.website} target="_blank" rel="noopener noreferrer" className="inline-block"><img src="/images/web_icon.png" alt="Website" className="w-10 h-10 rounded-lg" /></a>
              )}
            </div>
            {/* About section */}
            <div className="w-full max-w-xl mx-auto mb-6">
              <h3 className="font-semibold text-lg mb-2 text-blue-900 text-left">About</h3>
              <div className="text-base text-gray-700 whitespace-pre-line break-words overflow-wrap-anywhere bg-white/70 rounded-xl p-4 shadow-inner text-left">{about || "No about info yet."}</div>
            </div>
            {/* Upcoming Events section */}
            <div className="w-full max-w-xl mx-auto mb-6">
              <h3 className="font-semibold text-lg mb-2 text-blue-900 text-left">Upcoming Events</h3>
              {selectedGroupEventDetails.length > 0 ? (
                <ul className="space-y-3">
                  {selectedGroupEventDetails.map((event: any) => (
                    <li key={event.id}>
                      <a
                        href={`/event/${event.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full rounded-xl border bg-white/50 p-4 shadow flex flex-col items-start transition hover:bg-blue-100 focus:outline-none"
                      >
                        <div className="font-semibold text-lg text-blue-800">{event.name}</div>
                        {event.description && <div className="text-gray-600 mb-1">{event.description}</div>}
                        <div className="text-sm text-gray-700 flex flex-wrap gap-2">
                          <span>⏱ {event.duration || '--'} minutes</span>
                          <span>Location: {event.location === 'google_meet' ? 'Google Meet' : event.location_details}</span>
                          {event.max_participants && <span>Max: {event.max_participants}</span>}
                          {event.scheduled_time && <span>📅 {new Date(event.scheduled_time).toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>}
                        </div>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-gray-400">No events selected.</div>
              )}
            </div>
            {/* Schedule/Calendar section */}
            <div className="w-full max-w-xl mx-auto mb-6">
              <h3 className="font-semibold text-lg mb-2 text-blue-900 text-left">Schedule</h3>
              <div className="bg-white/50 rounded-xl p-4 shadow-inner">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-blue-900 font-semibold">
                    {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
                  </span>
                  <div className="flex gap-2">
                    <button onClick={handlePrevMonth} className="text-blue-400 hover:text-blue-600">&lt;</button>
                    <button onClick={handleNextMonth} className="text-blue-400 hover:text-blue-600">&gt;</button>
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-1 text-xs text-blue-700 mb-2">
                  {daysOfWeek.map(day => (
                    <span key={day.value}>{day.label}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1 text-sm">
                  {renderCalendar(oneToOneAvailability || availability)}
                </div>
                <div className="mt-4 text-xs text-blue-500 text-center">
                  Available days are highlighted in blue
                </div>
                {/* Removed under-calendar time slots for Template 2; times are shown in popup only */}
                {/* Removed external Book a meeting link as inline booking is supported */}
                {/* Removed external Book a meeting link as inline booking is supported */}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Template 3: Minimal with animated background */}
      {template === 3 && (
        <div className="relative w-full max-w-2xl flex flex-col items-center text-center min-h-[500px] py-8 px-2 rounded-2xl overflow-hidden shadow-lg bg-white/80">
          {/* Animated GIF background */}
          <div className="absolute inset-0 pointer-events-none select-none z-0" style={{
            background: `url(/images/${liblink.background || 'template_3_primary.gif'}) center/cover`, 
            opacity: 0.18, 
            borderRadius: '1rem'
          }} />
          <div className="relative z-10 flex flex-col items-center gap-2 w-full">
            <div className="rounded-full bg-white shadow-lg p-2 mb-2">
              {user?.avatar ? (
                <img src={`${apiUrl}/assets/uploads/users/avatars/${user.avatar}`} alt={user.name} className="w-24 h-24 rounded-full object-cover" />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center text-4xl font-bold text-gray-500">{user?.name?.charAt(0).toUpperCase()}</div>
              )}
            </div>
            <div className="text-2xl font-bold text-gray-900">{user?.name}</div>
            <div className="text-base text-gray-600 mb-2 break-words overflow-wrap-anywhere">{about || "Welcome to my minimal profile!"}</div>
            <div className="flex flex-wrap gap-2 justify-center mb-2">
              {previewData.social_links?.instagram && (
                <a href={previewData.social_links.instagram} target="_blank" rel="noopener noreferrer" className="inline-block"><img src="/images/insta-gradient.png" alt="Instagram" className="w-10 h-10 rounded-lg" /></a>
              )}
              {previewData.social_links?.facebook && (
                <a href={previewData.social_links.facebook} target="_blank" rel="noopener noreferrer" className="inline-block"><img src="/images/fb-gradient.png" alt="Facebook" className="w-10 h-10 rounded-lg" /></a>
              )}
              {previewData.social_links?.twitter && (
                <a href={previewData.social_links.twitter} target="_blank" rel="noopener noreferrer" className="inline-block"><img src="/images/twitter-gradient.svg" alt="Twitter" className="w-10 h-10 rounded-lg" /></a>
              )}
              {previewData.social_links?.linkedin && (
                <a href={previewData.social_links.linkedin} target="_blank" rel="noopener noreferrer" className="inline-block"><img src="/images/LinkedIn_icon.svg.png" alt="LinkedIn" className="w-10 h-10 rounded-lg" /></a>
              )}
              {previewData.social_links?.website && (
                <a href={previewData.social_links.website} target="_blank" rel="noopener noreferrer" className="inline-block"><img src="/images/web_icon.png" alt="Website" className="w-10 h-10 rounded-lg" /></a>
              )}
            </div>
            {/* About section */}
            {/* <div className="w-full max-w-xl mx-auto mb-6">
              <h3 className="font-semibold text-lg mb-2 text-gray-900 text-left">About</h3>
              <div className="text-base text-gray-700 whitespace-pre-line bg-white/70 rounded-xl p-4 shadow-inner text-left">{about || "No about info yet."}</div>
            </div> */}
            {/* Upcoming Events section */}
            <div className="w-full max-w-xl mx-auto mb-6">
              <h3 className="font-semibold text-lg mb-2 text-gray-900 text-left">Upcoming Events</h3>
              {selectedGroupEventDetails.length > 0 ? (
                <ul className="space-y-3">
                  {selectedGroupEventDetails.map((event: any) => (
                    <li key={event.id}>
                      <a
                        href={`/event/${event.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full rounded-xl border bg-white/50 p-4 shadow flex flex-col items-start transition hover:bg-gray-100 focus:outline-none"
                      >
                        <div className="font-semibold text-lg text-gray-800">{event.name}</div>
                        {event.description && <div className="text-gray-600 mb-1">{event.description}</div>}
                        <div className="text-sm text-gray-700 flex flex-wrap gap-2">
                          <span>⏱ {event.duration || '--'} minutes</span>
                          <span>Location: {event.location === 'google_meet' ? 'Google Meet' : event.location_details}</span>
                          {event.max_participants && <span>Max: {event.max_participants}</span>}
                          {event.scheduled_time && <span>📅 {new Date(event.scheduled_time).toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>}
                        </div>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-gray-400">No events selected.</div>
              )}
            </div>
            {/* Schedule/Calendar section */}
            <div className="w-full max-w-xl mx-auto mb-6">
              <h3 className="font-semibold text-lg mb-2 text-gray-900 text-left">Schedule</h3>
              <div className="bg-white/50 rounded-xl p-4 shadow-inner">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-900 font-semibold">
                    {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
                  </span>
                  <div className="flex gap-2">
                    <button onClick={handlePrevMonth} className="text-gray-400 hover:text-gray-600">&lt;</button>
                    <button onClick={handleNextMonth} className="text-gray-400 hover:text-gray-600">&gt;</button>
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-1 text-xs text-gray-700 mb-2">
                  {daysOfWeek.map(day => (
                    <span key={day.value}>{day.label}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1 text-sm">
                  {renderCalendar(oneToOneAvailability || availability)}
                </div>
                <div className="mt-4 text-xs text-gray-500 text-center">
                  Available days are highlighted in blue
                </div>
                {/* Removed under-calendar time slots for Template 3; times are shown in popup only */}
                {/* Removed external Book a meeting link as inline booking is supported */}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inline Booking Modal */}
      {isBookingModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsBookingModalOpen(false);
            }
          }}
        >
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
            <div className="text-lg font-semibold mb-2">Book a meeting</div>
            <div className="text-sm text-gray-600 mb-4">
              {selectedDate?.toLocaleDateString()} {selectedTime && `• ${new Date(`2000-01-01T${selectedTime}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })} - ${calculateEndTime(selectedTime)}`}
            </div>

            <div className="mb-4">
              {/* Tabs header */}
              <div className="mb-3 flex border-b">
                <button
                  type="button"
                  onClick={() => setBookingStep('time')}
                  className={cn("px-3 py-2 text-sm", bookingStep === 'time' ? 'border-b-2 border-blue-600 text-blue-700' : 'text-gray-500')}
                >
                  Select Time
                </button>
                <button
                  type="button"
                  onClick={() => selectedTime && setBookingStep('info')}
                  className={cn("px-3 py-2 text-sm", bookingStep === 'info' ? 'border-b-2 border-blue-600 text-blue-700' : 'text-gray-500', !selectedTime && 'cursor-not-allowed')}
                  disabled={!selectedTime}
                >
                  Your Info
                </button>
                {oneToOneEvent?.is_paid && (
                  <button
                    type="button"
                    onClick={() => bookingForm.booker_name && bookingForm.booker_email && bookingForm.booker_phone && setBookingStep('payment')}
                    className={cn("px-3 py-2 text-sm", bookingStep === 'payment' ? 'border-b-2 border-blue-600 text-blue-700' : 'text-gray-500', (!bookingForm.booker_name || !bookingForm.booker_email || !bookingForm.booker_phone) && 'cursor-not-allowed')}
                    disabled={!bookingForm.booker_name || !bookingForm.booker_email || !bookingForm.booker_phone}
                  >
                    Payment
                  </button>
                )}
              </div>

              {bookingStep === 'time' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2">
                  {isLoadingTimes ? (
                    <div className="text-sm text-gray-500">Loading times...</div>
                  ) : timeSlots.filter(s => s.isAvailable).length > 0 ? (
                    timeSlots.filter(s => s.isAvailable).map((slot, index) => (
                      <button
                        key={index}
                        onClick={() => { setSelectedTime(slot.start); setBookingStep('info'); }}
                        className={cn(
                          "p-1.5 sm:p-2 text-xs sm:text-sm rounded-lg border transition-colors duration-150",
                          "border-gray-200 hover:border-[#00223E] hover:bg-[#00223E]/5",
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
              )}
            </div>
            {bookingStep === 'info' && (
              <form onSubmit={handleInfoSubmit} className="space-y-3">
                <Input
                  label="Your Name"
                  name="booker_name"
                  value={bookingForm.booker_name}
                  onChange={handleBookingInput}
                  required
                />
                <Input
                  label="Your Email"
                  name="booker_email"
                  type="email"
                  value={bookingForm.booker_email}
                  onChange={handleBookingInput}
                  required
                />
                <Input
                  label="Your Phone Number"
                  name="booker_phone"
                  type="tel"
                  value={bookingForm.booker_phone}
                  onChange={handleBookingInput}
                  required
                />

                {bookingError && <div className="text-sm text-red-600">{bookingError}</div>}

                <div className="flex gap-2 justify-end pt-2">
                  <Button type="button" variant="secondary" onClick={() => setIsBookingModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button className="btn btn-primary" variant="secondary" type="submit" disabled={!selectedTime}>
                    {oneToOneEvent?.is_paid ? 'Continue to Payment' : 'Book Now'}
                  </Button>
                </div>
              </form>
            )}
            {bookingStep === 'payment' && oneToOneEvent && (
              <div className="space-y-4">
                {!createdBooking ? (
                  <>

                    <PaymentQRCode
                      bankName={oneToOneEvent.bank_name || ''}
                      bankAccountName={oneToOneEvent.bank_account_name || ''}
                      bankAccountNumber={oneToOneEvent.bank_account_number || ''}
                      amount={parseFloat(oneToOneEvent.price || '0')}
                      currency={oneToOneEvent.currency || 'VND'}
                      eventName={oneToOneEvent.name || ''}
                      guestName={bookingForm.booker_name}
                      guestEmail={bookingForm.booker_email}
                      guestPhone={bookingForm.booker_phone}
                    />


                    {bookingError && <div className="text-sm text-red-600">{bookingError}</div>}

                    <div className="flex gap-2 justify-end pt-2">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setBookingStep('info')}
                      >
                        Back
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        className="btn btn-primary"
                        onClick={submitInlineBooking}
                        disabled={bookingSubmitting}
                        isLoading={bookingSubmitting}
                      >
                        Book Now
                      </Button>
                    </div>
                  </>
                ) : (
                  // Show success message after booking created
                  <>
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex items-start">
                        <div className="flex-shrink-0">
                          <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="ml-3">
                          <h3 className="text-sm font-medium text-green-800">Booking Created Successfully!</h3>
                          <div className="mt-2 text-sm text-green-700">
                            <p>Your booking has been created. The host will confirm once payment is verified.</p>
                            <p className="mt-1">You will receive a confirmation email shortly.</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 justify-end pt-2">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          setIsBookingModalOpen(false);
                          setBookingForm({ booker_name: "", booker_email: "", booker_phone: "" });
                          setSelectedDate(null);
                          setSelectedTime(null);
                          setBookingStep('time');
                          setCreatedBooking(null);
                        }}
                      >
                        Done
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
} 