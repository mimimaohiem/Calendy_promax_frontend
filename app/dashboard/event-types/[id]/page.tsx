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
import imageCompression from 'browser-image-compression';

interface FormData {
  name: string;
  duration: number;
  location: string;
  location_details: string;
  description: string;
  type: 'one_on_one' | 'group';
  max_participants: number;
  scheduled_time: string | null;
  days: number[];
  startTime: string;
  endTime: string;
  banner: File | null;
  recurring_type: 'none' | 'weekly' | 'monthly';
  recurring_end_date: string | null;
  // Pricing fields
  is_paid: boolean;
  price: number;
  currency: string;
  // Bank information fields
  bank_name: string;
  bank_account_name: string;
  bank_account_number: string;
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
  const [showTelegramInstructions, setShowTelegramInstructions] = useState(false);
  const [isGettingChatId, setIsGettingChatId] = useState(false);
  const [notification, setNotification] = useState<{
    show: boolean;
    message: string;
    type: 'success' | 'error';
  }>({
    show: false,
    message: '',
    type: 'success'
  });
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '');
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
  const [formData, setFormData] = useState<FormData>({
    name: '',
    duration: 30,
    location: 'google_meet',
    location_details: '',
    description: '',
    type: 'one_on_one',
    max_participants: 2,
    scheduled_time: null,
    days: [],
    startTime: '',
    endTime: '',
    banner: null,
    recurring_type: 'none',
    recurring_end_date: null,
    // Pricing defaults
    is_paid: false,
    price: 100000,
    currency: 'VND',
    // Bank information defaults
    bank_name: '',
    bank_account_name: '',
    bank_account_number: '',
  });
  const isFirstRender = useRef(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [currentBannerUrl, setCurrentBannerUrl] = useState<string | null>(null);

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
          holidays: response.data.holidays.map((holiday: { date: string; name: string }) => ({
            date: holiday.date,
            name: holiday.name || 'Holiday'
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

        // Get available days and time ranges from existing availability rules
        const availableDays = parsedAvailabilityRules.weekly
          .filter(day => day.available)
          .map(day => day.day);

        let startTime = '';
        let endTime = '';

        // Get time range from first available day
        if (availableDays.length > 0) {
          const firstAvailableDay = parsedAvailabilityRules.weekly.find(day => day.available);
          if (firstAvailableDay && firstAvailableDay.ranges.length > 0) {
            startTime = firstAvailableDay.ranges[0].start;
            endTime = firstAvailableDay.ranges[0].end;
          }
        }

        setFormData({
          name: eventType.name,
          duration: eventType.duration,
          location: eventType.location,
          location_details: eventType.location_details || '',
          description: eventType.description || '',
          type: eventType.type,
          max_participants: eventType.max_participants || 2,
          scheduled_time: eventType.scheduled_time || null,
          days: availableDays,
          startTime: startTime,
          endTime: endTime,
          banner: null,
          recurring_type: eventType.recurrence_type || 'none',
          recurring_end_date: eventType.recurrence_end_date || null,
          // Pricing fields - set defaults for existing events
          is_paid: (eventType as any).is_paid || false,
          price: (eventType as any).price || 100000,
          currency: (eventType as any).currency || 'VND',
          // Bank information fields
          bank_name: (eventType as any).bank_name || '',
          bank_account_name: (eventType as any).bank_account_name || '',
          bank_account_number: (eventType as any).bank_account_number || '',
        });

        // Set current banner URL if exists
        if (eventType.banner) {
          setCurrentBannerUrl(`${apiUrl}/assets/uploads/event-types/${eventType.banner}`);
        }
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
    setIsSaving(true);
    setError('');
    setNotification({ show: false, message: '', type: 'success' });

    // Validation for paid events
    if (formData.is_paid) {
      if (!user?.telegram_chat_id) {
        setError('Telegram Chat ID is required for paid events. Please set it up in Settings first.');
        setShowTelegramInstructions(true);
        setIsSaving(false);
        return;
      }

      if (!formData.price || formData.price <= 0) {
        setError('Please enter a valid price for paid events.');
        setIsSaving(false);
        return;
      }

      if (!formData.bank_name || !formData.bank_account_name || !formData.bank_account_number) {
        setError('Please fill in all bank information for paid events.');
        setIsSaving(false);
        return;
      }
    }

    try {
      const formDataToSend = new FormData();
      
      // Add required fields
      formDataToSend.append('name', formData.name);
      formDataToSend.append('duration', formData.duration.toString());
      formDataToSend.append('location', formData.location);
      formDataToSend.append('type', formData.type);

      // Add optional fields
      if (formData.location_details) {
        formDataToSend.append('location_details', formData.location_details);
      }
      if (formData.description) {
        formDataToSend.append('description', formData.description);
      }

      // Add pricing fields
      formDataToSend.append('is_paid', formData.is_paid ? '1' : '0');
      if (formData.is_paid) {
        formDataToSend.append('price', formData.price.toString());
        formDataToSend.append('currency', formData.currency);
        // Add bank information for paid events
        if (formData.bank_name) {
          formDataToSend.append('bank_name', formData.bank_name);
        }
        if (formData.bank_account_name) {
          formDataToSend.append('bank_account_name', formData.bank_account_name);
        }
        if (formData.bank_account_number) {
          formDataToSend.append('bank_account_number', formData.bank_account_number);
        }
      }
      
      if (formData.type === 'group') {
        formDataToSend.append('max_participants', formData.max_participants.toString());
        if (formData.scheduled_time) {
          formDataToSend.append('scheduled_time', formData.scheduled_time);
        }
        formDataToSend.append('recurring_type', formData.recurring_type);
        if (formData.recurring_type !== 'none' && formData.recurring_end_date) {
          formDataToSend.append('recurring_end_date', formData.recurring_end_date);
        }
      }

      // Add banner if selected
      if (formData.banner) {
        formDataToSend.append('banner', formData.banner);
      }

      // Add availability rules
      const availabilityRules = {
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
      };

      // Append availability_rules as a nested array
      Object.entries(availabilityRules).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          value.forEach((item, index) => {
            if (typeof item === 'object') {
              Object.entries(item).forEach(([itemKey, itemValue]) => {
                formDataToSend.append(`availability_rules[${key}][${index}][${itemKey}]`, 
                  typeof itemValue === 'object' ? JSON.stringify(itemValue) : String(itemValue)
                );
              });
            } else {
              formDataToSend.append(`availability_rules[${key}][${index}]`, String(item));
            }
          });
        } else {
          formDataToSend.append(`availability_rules[${key}]`, String(value));
        }
      });

      if (isNew) {
        const created = await eventTypeApi.create(formDataToSend);
        if (created.status === 'success') {
          setNotification({
            show: true,
            message: 'Event type created successfully',
            type: 'success'
          });
          router.push('/dashboard/event-types');
        } else {
          console.error('Failed to create event type:', created.message);
          setNotification({
            show: true,
            message: created.message || 'Failed to create event type',
            type: 'error'
          });
          if (created.message?.includes('Google account')) {
            setShowGooglePopup(true);
          }
        }
      } else {
        const updated = await eventTypeApi.update(Number(params.id), formDataToSend as any);
        if (updated.status === 'success') {
          setNotification({
            show: true,
            message: 'Event type updated successfully',
            type: 'success'
          });
          router.push('/dashboard/event-types');
        } else {
          console.error('Failed to update event type:', updated.message);
          setNotification({
            show: true,
            message: updated.message || 'Failed to update event type',
            type: 'error'
          });
          if (updated.message?.includes('Google account')) {
            setShowGooglePopup(true);
          }
        }
      }
    } catch (error: any) {
      console.error('Failed to save event type:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to save event type';
      setNotification({
        show: true,
        message: errorMessage,
        type: 'error'
      });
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
    
    setFormData(prev => {
      const newData = { ...prev };
      if (name === 'duration') {
        newData.duration = parseInt(value) || 30;
      } else {
        (newData as any)[name] = value;
      }
      return newData;
    });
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

  const handleGetChatId = () => {
    setIsGettingChatId(true);
    
    // Tạo deep link để mở Telegram bot
    const botUsername = 'LiblotBot';
    const deepLink = `https://t.me/${botUsername}?start`;
    
    // Mở Telegram
    window.open(deepLink, '_blank');
    
    // Hiển thị hướng dẫn
    setShowTelegramInstructions(true);
    
    // Tự động ẩn loading sau 3 giây
    setTimeout(() => {
      setIsGettingChatId(false);
    }, 3000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Check file type
    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
      setError('Please select a valid image file (PNG, JPG, or JPEG)');
      return;
    }
    // Always resize to max 800px width while maintaining 9:16 ratio
    let processedFile = file;
    try {
      processedFile = await imageCompression(file, {
        maxSizeMB: 2,
        maxWidthOrHeight: 800,
        useWebWorker: true,
      });
    } catch (err) {
      setError('Image compression failed');
      return;
    }
    // Auto-crop to 9:16 portrait and create PNG
    const img = new window.Image();
    img.onload = () => {
      // Determine crop rectangle to achieve 9:16 portrait ratio
      const desiredRatio = 9 / 16; // width / height for portrait
      const imgRatio = img.width / img.height;

      let cropWidth = img.width;
      let cropHeight = img.height;

      if (imgRatio > desiredRatio) {
        // Image is too wide → limit width
        cropHeight = img.height;
        cropWidth = Math.round(cropHeight * desiredRatio);
      } else {
        // Image is too tall → limit height
        cropWidth = img.width;
        cropHeight = Math.round(cropWidth * (16 / 9));
      }

      const cropX = Math.max(0, Math.floor((img.width - cropWidth) / 2));
      const cropY = Math.max(0, Math.floor((img.height - cropHeight) / 2));

      // Target dimensions (max width 800, keep 9:16)
      const targetWidth = Math.min(800, cropWidth);
      const targetHeight = Math.round(targetWidth * (16 / 9));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setError('Failed to process image');
        return;
      }

      ctx.drawImage(
        img,
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        0,
        0,
        targetWidth,
        targetHeight
      );

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            setError('Failed to export image');
            return;
          }
          // Create PNG file
          const pngFile = new File([blob], 'banner.png', {
            type: 'image/png',
            lastModified: new Date().getTime(),
          });
          setFormData((prev) => ({ ...prev, banner: pngFile }));
          setPreviewUrl(canvas.toDataURL('image/png'));
        },
        'image/png',
        0.92
      );
    };
    img.onerror = () => setError('Invalid image file');
    img.src = URL.createObjectURL(processedFile);
  };

  // Cleanup preview URL when component unmounts
  useEffect(() => {
    return (
      
) => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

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
          <span className="w-3 h-3 rounded-full bg-[#FFC46C] mr-2 flex-shrink-0" /> {/* Thêm flex-shrink-0 */}
          <h2 className="text-lg font-semibold break-words overflow-hidden whitespace-normal"> {/* Thêm whitespace-normal */}
            {formData.name || 'New Meeting'}
          </h2>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0"> {/* Thêm flex-shrink-0 */}
          <Button
            type="submit"
            form="event-type-form"
            isLoading={isSaving}
            className='btn btn-primary'
          >
            Save changes
          </Button>
        </div>
      </div>

      {/* Notification */}
      {notification.show && (
        <div className={`fixed top-4 right-4 p-4 rounded-md shadow-md ${
          notification.type === 'success' ? 'bg-green-500' : 'bg-red-500'
        } text-white z-50`}>
          {notification.message}
        </div>
      )}

      {/* Main content: two columns */}
      <div className="flex-1 flex flex-col md:flex-row gap-8 px-8 py-8 max-w-7xl mx-auto w-full">
        {/* Left: Preview */}
        <div className="w-full md:w-2/3 lg:w-3/5">
                      <div className="bg-white rounded-lg shadow p-0 md:p-0 border">
              <div className="bg-[#669999] text-white text-sm px-4 py-2 rounded-t-lg">
                This is a preview. To book an event, share the link with your invitees.
              </div>
              <div className="flex flex-col md:flex-row">
                {/* Event Info */}
                <div className="flex-1 p-6 border-r border-gray-100 overflow-hidden">
                  {/* Banner Image */}
                  {(previewUrl || currentBannerUrl) && (
                    <div className="mb-4 flex justify-center">
                      <img 
                        src={previewUrl || currentBannerUrl || ''} 
                        alt="Event banner" 
                        className="w-full max-w-sm rounded-lg shadow-sm object-cover"
                        style={{ aspectRatio: '9/16' }}
                      />
                    </div>
                  )}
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
                      className={formData.type === 'one_on_one' ? 'btn-primary' : 'btn-secondary'}
                      onClick={() => setFormData(prev => ({ ...prev, type: 'one_on_one' }))}
                    >
                      One-on-One
                    </Button>
                    <Button
                      type="button"
                      variant={formData.type === 'group' ? 'primary' : 'secondary'}
                      size="sm"
                      className={formData.type === 'group' ? 'btn-primary' : 'btn-secondary'}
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
                                const [year, month, day] = date.split('-');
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
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Recurring Event
                        </label>
                        <div className="space-y-2">
                          <Select
                            name="recurring_type"
                            value={formData.recurring_type}
                            onChange={(e) => setFormData(prev => ({ ...prev, recurring_type: e.target.value as 'none' | 'weekly' | 'monthly' }))}
                            className="mt-1"
                          >
                            <option value="none">No Recurrence</option>
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                          </Select>
                          {formData.recurring_type !== 'none' && (
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                End Date
                              </label>
                              <Input
                                type="date"
                                name="recurring_end_date"
                                value={formData.recurring_end_date || ''}
                                onChange={(e) => setFormData(prev => ({ ...prev, recurring_end_date: e.target.value }))}
                                min={formData.scheduled_time?.split('T')[0]}
                                required
                                className="mt-1"
                              />
                              <p className="mt-1 text-sm text-gray-500">
                                Select when this recurring event should end
                              </p>
                            </div>
                          )}
                        </div>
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

                <div>
                  <label htmlFor="banner" className="block text-sm font-medium text-gray-700">
                    Banner Image 
                    <span className="text-xs text-gray-500 ml-1">
                      (9:16 portrait ratio recommended)
                    </span>
                  </label>
                  <input
                    type="file"
                    name="banner"
                    id="banner"
                    accept=".png,.jpg,.jpeg"
                    onChange={handleFileChange}
                    className="mt-1 block w-full text-sm text-gray-500
                      file:mr-4 file:py-2 file:px-4
                      file:rounded-md file:border-0
                      file:text-sm file:font-semibold
                      file:bg-indigo-50 file:text-indigo-700
                      hover:file:bg-indigo-100"
                  />
                  {(formData.banner || currentBannerUrl) && (
                    <div className="mt-2">
                      {formData.banner && (
                        <p className="text-sm text-gray-500">Selected file: {formData.banner.name}</p>
                      )}
                      {(previewUrl || currentBannerUrl) && (
                        <div className="mt-2">
                          <img 
                            src={previewUrl || currentBannerUrl || ''} 
                            alt="Banner preview" 
                            className="max-w-xs rounded-lg shadow-sm object-cover"
                            style={{ aspectRatio: '9/16' }}
                          />
                        </div>
                      )}
                    </div>
                  )}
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
                    {formData.location === 'offline' && (
                      <>
                        <option value={120}>120 minutes (2 hours)</option>
                        <option value={180}>180 minutes (3 hours)</option>
                        <option value={240}>240 minutes (4 hours)</option>
                        <option value={300}>300 minutes (5 hours)</option>
                      </>
                    )}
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
                    className={formData.location === 'google_meet' ? 'btn-primary' : 'btn-secondary'}
                    onClick={() => setFormData(prev => ({ ...prev, location: 'google_meet' }))}
                  >
                    Google Meet
                  </Button>
                  <Button
                    type="button"
                    variant={formData.location === 'offline' ? 'primary' : 'secondary'}
                    size="sm"
                    className={formData.location === 'offline' ? 'btn-primary' : 'btn-secondary'}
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

            {/* Pricing */}
            <Card>
              <CardHeader>
                <CardTitle>Pricing</CardTitle>
                <CardDescription>Set up payment for your event</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Free/Paid Toggle */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Event Type
                  </label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant={!formData.is_paid ? 'primary' : 'secondary'}
                      size="sm"
                      className={!formData.is_paid ? 'btn-primary' : 'btn-secondary'}
                      onClick={() => setFormData(prev => ({ ...prev, is_paid: false, price: 0 }))}
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                      </svg>
                      Free Event
                    </Button>
                    <Button
                      type="button"
                      variant={formData.is_paid ? 'primary' : 'secondary'}
                      size="sm"
                      className={formData.is_paid ? 'btn-primary' : 'btn-secondary'}
                      onClick={() => setFormData(prev => ({ ...prev, is_paid: true, price: prev.price || 100000 }))}
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      Paid Event
                    </Button>
                  </div>
                </div>

                {/* Telegram Chat ID Warning for Paid Events - COMMENTED OUT - Now using group notifications */}
                {/* {formData.is_paid && !user?.telegram_chat_id && (
                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0">
                        <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <h3 className="text-sm font-medium text-yellow-800">
                          Telegram Chat ID Required
                        </h3>
                        <div className="mt-2 text-sm text-yellow-700">
                          <p>Paid events require Telegram notifications to confirm bookings. Please set up your Telegram Chat ID first.</p>
                        </div>
                        <div className="mt-4 flex space-x-3">
                          <button
                            type="button"
                            onClick={handleGetChatId}
                            disabled={isGettingChatId}
                            className="text-sm text-green-600 hover:text-green-800 underline font-medium disabled:opacity-50"
                          >
                            {isGettingChatId ? '⏳ Opening Telegram...' : '🤖 Get Chat ID Automatically'}
                          </button>
                          <a
                            href="/dashboard/settings"
                            className="text-sm text-blue-600 hover:text-blue-800 underline"
                          >
                            Go to Settings
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                )} */}

                {/* Pricing Details - Only show when paid is selected */}
                {formData.is_paid && (
                  <div className="space-y-6 p-4 bg-gray-50 rounded-lg border">
                    {/* Price and Currency */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">
                          Price
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <span className="text-gray-500 text-sm">$</span>
                          </div>
                          <input
                            type="number"
                            id="price"
                            name="price"
                            value={formData.price || ''}
                            onChange={(e) => {
                              const value = e.target.value;
                              const numValue = parseFloat(value);
                              setFormData(prev => ({ ...prev, price: isNaN(numValue) ? 0 : numValue }));
                            }}
                            min="0"
                            step="0.01"
                            className="pl-8 mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]"
                            placeholder="0.00"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="currency" className="block text-sm font-medium text-gray-700 mb-1">
                          Currency
                        </label>
                        <select
                          id="currency"
                          name="currency"
                          value={formData.currency}
                          onChange={(e) => setFormData(prev => ({ ...prev, currency: e.target.value }))}
                          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                        >
                          <option value="VND">VND</option>
                          <option value="USD">USD</option>
                        </select>
                      </div>
                    </div>

                    {/* Bank Information - Only show when paid is selected */}
                    {formData.is_paid && (
                      <div className="space-y-4">
                        <h3 className="text-sm font-medium text-gray-700">Bank Information</h3>
                        <div className="space-y-4">
                          <div>
                            <label htmlFor="bank_name" className="block text-sm font-medium text-gray-700 mb-1">
                              Bank Name
                            </label>
                            <input
                              type="text"
                              id="bank_name"
                              name="bank_name"
                              value={formData.bank_name}
                              onChange={handleInputChange}
                              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                              placeholder="e.g., Vietcombank, Techcombank"
                              required
                            />
                          </div>
                          <div>
                            <label htmlFor="bank_account_name" className="block text-sm font-medium text-gray-700 mb-1">
                              Account Holder Name
                            </label>
                            <input
                              type="text"
                              id="bank_account_name"
                              name="bank_account_name"
                              value={formData.bank_account_name}
                              onChange={handleInputChange}
                              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                              placeholder="Full name on bank account"
                              required
                            />
                          </div>
                          <div>
                            <label htmlFor="bank_account_number" className="block text-sm font-medium text-gray-700 mb-1">
                              Account Number
                            </label>
                            <input
                              type="text"
                              id="bank_account_number"
                              name="bank_account_number"
                              value={formData.bank_account_number}
                              onChange={handleInputChange}
                              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                              placeholder="Bank account number"
                              required
                            />
                          </div>
                        </div>
                      </div>
                    )}

                  </div>
                )}

                {/* Free Event Info */}
                {!formData.is_paid && (
                  <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                    <div className="flex items-center">
                      <svg className="w-5 h-5 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-sm text-green-800 font-medium">Free Event</span>
                    </div>
                    <p className="mt-1 text-sm text-green-700">
                      This event is free for all participants. No payment processing required.
                    </p>
                  </div>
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
                    {user?.avatar ? (
                      <img
                        src={`${apiUrl}/assets/uploads/users/avatars/${user.avatar}`}
                        alt={user.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      user?.name.charAt(0).toUpperCase()
                    )}
                  </span>
                  <span>{user?.name}</span>
                  {/* <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gray-200 text-gray-700 font-bold">
                    {user?.name?.[0] || 'T'}
                  </span>
                  <span>{user?.name}</span> */}
                </div>
              </CardContent>
            </Card>

            {/* Save button for mobile */}
            <div>
              <Button type="submit" isLoading={isSaving} className="w-full btn btn-primary">
                Save changes
              </Button>
            </div>
          </form>
        </div>
      </div>

      {showGooglePopup && (
        <GoogleLinkPopup
          onClose={() => {
            setShowGooglePopup(false);
            setFormData(prev => ({ ...prev, location: 'offline' }));
          }}
          onSuccess={() => {
            setShowGooglePopup(false);
          }}
        />
      )}

      {/* Telegram Instructions Modal */}
      {showTelegramInstructions && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">📱 How to get your Telegram Chat ID:</h3>
            
            <div className="space-y-3 text-sm text-gray-700">
              <div className="p-3 bg-green-50 border border-green-200 rounded">
                <h4 className="font-medium text-green-900 mb-1">🚀 Quick Method:</h4>
                <ol className="list-decimal list-inside space-y-1 text-green-800">
                  <li>Click the <strong>"🤖 Get Chat ID Automatically"</strong> button above</li>
                  <li>Telegram will open automatically with @LiblotBot</li>
                  <li><strong>Type "/start"</strong> in the chat and send it</li>
                  <li>Bot will reply with your Chat ID</li>
                  <li>Copy the Chat ID and add it to your Settings</li>
                </ol>
              </div>
            </div>

            <div className="mt-6 flex justify-end space-x-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowTelegramInstructions(false)}
                className="btn btn-secondary"
              >
                Close
              </Button>
              <a
                href="/dashboard/settings"
                className="btn btn-primary"
              >
                Go to Settings
              </a>
            </div>
          </div>
        </div>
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