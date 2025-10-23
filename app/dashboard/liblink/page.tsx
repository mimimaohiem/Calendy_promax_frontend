"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Input, Button, Card, Loading } from "@/components/common";
import { Textarea } from "@/components/common";
import { liblinkApi, availabilityApi, eventTypeApi } from "@/lib/api";
import { cn } from "@/utils/cn";

interface LiblinkData {
  about: string;
  social_links: {
    twitter?: string;
    linkedin?: string;
    website?: string;
    instagram?: string;
    facebook?: string;
  };
  schedule: any;
  events: any[];
  slug?: string;
  template?: number;
  background?: string;
}

export default function LiblinkPage() {
  const { user } = useAuth();
  const [liblink, setLiblink] = useState<LiblinkData | null>(null);
  const [about, setAbout] = useState("");
  const [socialLinks, setSocialLinks] = useState({ twitter: "", linkedin: "", website: "", instagram: "", facebook: "" });
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [availability, setAvailability] = useState<any>(null);
  const [eventTypes, setEventTypes] = useState<any[]>([]);
  const [groupEvents, setGroupEvents] = useState<any[]>([]);
  const [oneToOneEvents, setOneToOneEvents] = useState<any[]>([]);
  const [selectedGroupEvents, setSelectedGroupEvents] = useState<number[]>([]);
  const [selectedOneToOneEvent, setSelectedOneToOneEvent] = useState<number | null>(null);
  const [oneToOneAvailability, setOneToOneAvailability] = useState<any>(null);
  const [template, setTemplate] = useState<number>(1);
  const [background, setBackground] = useState<string>('');
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || "http://localhost";
  
  // Calendar logic (reuse from event-types)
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
    if (!avail || !avail.weekly) return false;
    const formatter = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' });
    const dateString = formatter.format(date);
    if (avail.holidays?.some((h: any) => h.date === dateString)) return false;
    const dateSpecific = avail.date_specific?.find((d: any) => d.date === dateString);
    if (dateSpecific) return dateSpecific.available;
    const weeklyDay = avail.weekly.find((w: any) => w.day === dayOfWeek);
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
        <div
          key={day}
          className={cn(
            'w-8 h-8 flex items-center justify-center rounded-full',
            available ? 'bg-blue-100 text-blue-700 font-semibold' : 'text-gray-400'
          )}
        >
          {day}
        </div>
      );
    }
    return days;
  }

  const [eventTypesLoading, setEventTypesLoading] = useState(true);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [oneToOneAvailabilityLoading, setOneToOneAvailabilityLoading] = useState(false);

  const [notification, setNotification] = useState<{
    show: boolean;
    message: string;
    type: 'success' | 'error';
  }>({
    show: false,
    message: '',
    type: 'success',
  });

  useEffect(() => {
    fetchLiblink();
    fetchAvailability();
    fetchEventTypes();
  }, []);

  // Khi load liblink, tự động set lại state chọn event
  useEffect(() => {
    if (liblink?.events) {
      setSelectedGroupEvents(liblink.events.filter((e: any) => e.type === 'group').map((e: any) => e.id));
      const one = liblink.events.find((e: any) => e.type === 'one_on_one');
      setSelectedOneToOneEvent(one ? one.id : null);
    }
  }, [liblink]);

  // Khi chọn event one-to-one, lấy availability riêng
  useEffect(() => {
    if (selectedOneToOneEvent) {
      fetchOneToOneAvailability(selectedOneToOneEvent);
    } else {
      setOneToOneAvailability(null);
    }
  }, [selectedOneToOneEvent]);

  const fetchLiblink = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await liblinkApi.getLiblink();
      if (data.status === "success" && data.data) {
        setLiblink(data.data);
        setAbout(data.data.about || "");
        setSocialLinks({
          twitter: data.data.social_links?.twitter || "",
          linkedin: data.data.social_links?.linkedin || "",
          website: data.data.social_links?.website || "",
          instagram: data.data.social_links?.instagram || "",
          facebook: data.data.social_links?.facebook || "",
        });
        setTemplate(data.data.template || 1);
        setBackground(data.data.background || "");
      }
    } catch (e) {
    //   setError("Failed to load Liblink data");
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailability = async () => {
    setAvailabilityLoading(true);
    try {
      const data = await availabilityApi.get();
      if (data.status === "success" && data.data) {
        setAvailability(data.data);
      }
    } catch (e) {
      // ignore error for now
    } finally {
      setAvailabilityLoading(false);
    }
  };

  const fetchEventTypes = async () => {
    setEventTypesLoading(true);
    try {
      const data = await eventTypeApi.getActiveForLiblink();
      if (data.status === "success" && data.data) {
        
        setEventTypes(data.data);
        setGroupEvents(data.data.filter((e: any) => e.type === 'group'));
        setOneToOneEvents(data.data.filter((e: any) => e.type === 'one_on_one'));
      }
    } catch (e) {
      console.error('Error fetching active events:', e);
    } finally {
      setEventTypesLoading(false);
    }
  };

  const fetchOneToOneAvailability = async (eventTypeId: number) => {
    setOneToOneAvailabilityLoading(true);
    try {
      const res = await eventTypeApi.getOne(eventTypeId);
      if (res.status === 'success' && res.data && res.data.availability_rules) {
        const rules = res.data.availability_rules;
        // Normalize availability rules (handle JSON strings, ensure proper types)
        const normalized = {
          timezone: rules.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
          holidays: Array.isArray(rules.holidays) ? rules.holidays : [],
          date_specific: Array.isArray(rules.date_specific) ? rules.date_specific.map((d: any) => ({
            date: d.date,
            available: typeof d.available === 'string' ? d.available === 'true' : !!d.available,
            ranges: Array.isArray(d.ranges)
              ? d.ranges.map((r: any) => (typeof r === 'string' ? JSON.parse(r) : r))
              : [],
          })) : [],
          weekly: Array.isArray(rules.weekly) ? rules.weekly.map((w: any) => ({
            day: typeof w.day === 'string' ? parseInt(w.day) : w.day,
            available: typeof w.available === 'string' ? w.available === 'true' : !!w.available,
            ranges: Array.isArray(w.ranges)
              ? w.ranges.map((r: any) => (typeof r === 'string' ? JSON.parse(r) : r))
              : [],
          })) : [],
        };
        setOneToOneAvailability(normalized);
      }
    } catch (e) {
      setOneToOneAvailability(null);
    } finally {
      setOneToOneAvailabilityLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const events = [
        ...groupEvents.filter(e => selectedGroupEvents.includes(e.id)).map(e => ({ id: e.id, type: 'group', name: e.name })),
        ...(selectedOneToOneEvent
          ? oneToOneEvents.filter(e => e.id === selectedOneToOneEvent).map(e => ({ id: e.id, type: 'one_on_one', name: e.name }))
          : []),
      ];
      const data = await liblinkApi.updateLiblink({
        about,
        social_links: socialLinks,
        events,
        template,
        background,
      });
      if (data.status === "success") {
        setLiblink(data.data);
        setIsEditing(false);
        setNotification({ show: true, message: 'Liblink updated successfully', type: 'success' });
      } else {
        setError("Failed to save");
        setNotification({ show: true, message: data.message || 'Failed to save', type: 'error' });
      }
    } catch (e) {
      setError("Failed to save");
      setNotification({ show: true, message: 'Failed to save', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  // Tự động ẩn notification sau 3s
  useEffect(() => {
    if (notification.show) {
      const timer = setTimeout(() => {
        setNotification(n => ({ ...n, show: false }));
      }, 3000);
      return (
      
) => clearTimeout(timer);
    }
  }, [notification.show]);

  if (loading) return <Loading size="lg" className="my-16" />;
  if (!user) return <div className="p-8 text-center">Please login.</div>;

  // Dữ liệu preview realtime
  const previewData = {
    ...liblink,
    about,
    social_links: socialLinks,
    background,
  };

  // Xác định trạng thái loading cho review
  const reviewLoading = loading || availabilityLoading || eventTypesLoading || (selectedOneToOneEvent && oneToOneAvailabilityLoading);

  // Lấy thông tin chi tiết các event group đã chọn
  const selectedGroupEventDetails = groupEvents.filter(e => selectedGroupEvents.includes(e.id));

  return (
    <div className="max-w-5xl mx-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-8">
      {/* Notification */}
      {notification.show && (
        <div className={`fixed top-4 right-4 p-4 rounded-md shadow-md z-50 text-white ${
          notification.type === 'success' ? 'bg-green-500' : 'bg-red-500'
        }`}>
          {notification.message}
        </div>
      )}
      {/* Left: Form chỉnh sửa */}
      <div>
        <Card className="p-6 rounded-xl shadow-md">
          <h2 className="text-xl font-bold mb-4">Edit Liblink</h2>
          <div className="mb-6">
            <h3 className="font-semibold text-lg mb-2">About</h3>
            <Textarea
              value={about}
              onChange={e => {
                if (e.target.value.length <= 250) {
                  setAbout(e.target.value);
                }
              }}
              rows={4}
            />
            <div className={`text-xs mt-1 ${
              about.length > 250 ? 'text-red-500' : 'text-gray-500'
            }`}>
              {about.length}/250 characters
            </div>
          </div>
          <div className="mb-6">
            <h3 className="font-semibold text-lg mb-2">Social Links</h3>
            <div className="flex flex-col gap-2">
              <Input label="Twitter" value={socialLinks.twitter} onChange={e => setSocialLinks({ ...socialLinks, twitter: e.target.value })} />
              <Input label="LinkedIn" value={socialLinks.linkedin} onChange={e => setSocialLinks({ ...socialLinks, linkedin: e.target.value })} />
              <Input label="Website" value={socialLinks.website} onChange={e => setSocialLinks({ ...socialLinks, website: e.target.value })} />
              <Input label="Instagram" value={socialLinks.instagram} onChange={e => setSocialLinks({ ...socialLinks, instagram: e.target.value })} />
              <Input label="Facebook" value={socialLinks.facebook} onChange={e => setSocialLinks({ ...socialLinks, facebook: e.target.value })} />
            </div>
          </div>
          <div className="mb-6">
            <h3 className="font-semibold text-lg mb-2">Event Group</h3>
            <div className="flex flex-col gap-2">
              {groupEvents.length === 0 && <div className="text-gray-500 text-sm">You do not have any event groups.</div>}
              {groupEvents.map(event => (
                <label key={event.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedGroupEvents.includes(event.id)}
                    onChange={e => {
                      if (e.target.checked) {
                        setSelectedGroupEvents(prev => [...prev, event.id]);
                      } else {
                        setSelectedGroupEvents(prev => prev.filter(id => id !== event.id));
                      }
                    }}
                    className="form-checkbox" style={{ accentColor: '#00223E' }}
                  />
                  <span>{event.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="mb-6">
            <h3 className="font-semibold text-lg mb-2">Event One-to-One</h3>
            <div className="flex flex-col gap-2">
              {oneToOneEvents.length === 0 && <div className="text-gray-500 text-sm">You do not have any one-to-one events yet.</div>}
              {oneToOneEvents.map(event => (
                <label key={event.id} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="oneToOneEvent"
                    checked={selectedOneToOneEvent === event.id}
                    onChange={() => setSelectedOneToOneEvent(event.id)}
                    className="form-radio" style={{ accentColor: '#00223E' }}
                  />
                  <span>{event.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="mb-6">
            <h3 className="font-semibold text-lg mb-2">Template Style</h3>
            <div className="flex flex-col md:flex-row gap-2">
              {[1,2,3].map(num => (
                <button
                  key={num}
                  type="button"
                  className={`px-4 py-2 rounded border transition-all duration-150 ${template === num ? 'btn btn-primary' : 'btn btn-secondary'}`}
                  onClick={() => setTemplate(num)}
                >
                  Template {num}
                </button>
              ))}
            </div>
          </div>
          {template === 3 && (
            <div className="mb-6">
              <h3 className="font-semibold text-lg mb-2">Background (Template 3 only)</h3>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'template_3_primary.gif', name: 'Animated Primary', preview: '/images/template_3_primary.gif' },
                  { id: 'template_3.gif', name: 'Animated Secondary', preview: '/images/template_3.gif' },
                  { id: 'background_web.jpg', name: 'Static Web', preview: '/images/background_web.jpg' },
                  { id: 'background_web_primary.jpg', name: 'Static Primary', preview: '/images/background_web_primary.jpg' },
                ].map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setBackground(bg.id)}
                    className={`relative p-2 rounded-lg border-2 transition-all ${
                      background === bg.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="aspect-video bg-cover bg-center rounded mb-2" style={{ backgroundImage: `url(${bg.preview})` }} />
                    <div className="text-sm font-medium text-center">{bg.name}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
          {error && <div className="text-red-500 mb-2">{error}</div>}
          {/* Hiển thị link public liblink nếu có slug */}
          {liblink?.slug && (
            <a
                href={`/${liblink.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block mt-2 text-blue-600 hover:underline text-sm"
            >
                View public profile: {window.location.origin}/{liblink.slug}
            </a>
            )}
          <div className="flex gap-2 justify-end">
            <Button 
              onClick={handleSave} 
              isLoading={saving} 
              disabled={about.length > 250}
              className="btn btn-primary"
            >
              Save
            </Button>
          </div>
        </Card>
      </div>
      {/* Right: Preview card */}
      <div>
        <Card className="p-6 rounded-xl shadow-md">
          {reviewLoading ? (
            <Loading size="lg" className="my-16" />
          ) : (
            <>
              {template === 1 && (
                // Classic template
                <div>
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
                        {previewData.social_links?.website && (
                          <a href={previewData.social_links.website} target="_blank" rel="noopener noreferrer">
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z" /></svg>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mb-6">
                    <h3 className="font-semibold text-lg mb-2">About</h3>
                    <div className="text-base text-gray-600 whitespace-pre-line break-words overflow-wrap-anywhere">{previewData.about || "No about info yet."}</div>
                  </div>
                  <div className="mb-6">
                    <h3 className="font-semibold text-lg mb-2">Upcoming Events</h3>
                    {/* Hiển thị event group đã chọn */}
                    {selectedGroupEventDetails.length > 0 && (
                      <ul className="space-y-2 mb-4">
                        {selectedGroupEventDetails.map((event: any) => {
                          return (
                            <li key={event.id} className="border rounded p-2">
                              <div className="font-semibold text-lg">{event.name}</div>
                              {event.description && <div className="text-gray-600 mb-1">{event.description}</div>}
                              <div className="text-sm text-gray-700 flex flex-wrap gap-2">
                                <span>⏱ {event.duration || '--'} minutes</span>
                                <span>Location: {event.location === 'google_meet' ? 'Google Meet' : event.location_details}</span>
                                {event.max_participants && <span>Max: {event.max_participants}</span>}
                                {event.scheduled_time && <span>📅 {new Date(event.scheduled_time).toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}                
                  </div>
                  {/* Lịch: nếu có event one-to-one thì lấy availability riêng, còn lại lấy availability chung */}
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
                      {/* Nút Book a meeting chỉ hiển thị nếu có event one-to-one */}
                      {!!selectedOneToOneEvent && (
                        <div className="mt-4 flex justify-center">
                          <button className="px-6 py-2 btn btn-primary">
                            Book a meeting
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
              {template === 2 && (
                // Profolio style template
                <div className="relative bg-gradient-to-b from-blue-100/60 to-white rounded-2xl shadow-lg p-6 flex flex-col items-center text-center min-h-[500px]">
                  <div className="absolute inset-0 pointer-events-none select-none" style={{background: 'url(/images/background_web_primary.jpg) center/cover', opacity: 0.15, zIndex: 0}} />
                  <div className="relative z-10 flex flex-col items-center gap-2 w-full">
                    <div className="rounded-full bg-white shadow-lg p-2 mb-2">
                      {user?.avatar ? (
                        <img src={`${apiUrl}/assets/uploads/users/avatars/${user.avatar}`} alt={user.name} className="w-24 h-24 rounded-full object-cover" />
                      ) : (
                        <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center text-4xl font-bold text-gray-500">{user?.name?.charAt(0).toUpperCase()}</div>
                      )}
                    </div>
                    <div className="text-2xl font-bold text-blue-900">{user?.name}</div>
                    <div className="text-base text-gray-600 mb-2">{about || "From profolio with love 💖"}</div>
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
                      <h3 className="font-semibold text-lg mb-2 text-blue-900 text-left">About</h3>
                      <div className="text-base text-gray-700 whitespace-pre-line bg-white/70 rounded-xl p-4 shadow-inner text-left">{about || "No about info yet."}</div>
                    </div> */}
                    {/* Upcoming Events section */}
                    <div className="w-full max-w-xl mx-auto mb-6">
                      <h3 className="font-semibold text-lg mb-2 text-blue-900 text-left">Upcoming Events</h3>
                      {selectedGroupEventDetails.length > 0 ? (
                        <ul className="space-y-3">
                          {selectedGroupEventDetails.map((event: any) => (
                            <li key={event.id}>
                              <button type="button" className="w-full rounded-xl border bg-white/50 p-4 shadow flex flex-col items-start transition hover:bg-blue-100 focus:outline-none">
                                <div className="font-semibold text-lg text-blue-800">{event.name}</div>
                                {event.description && <div className="text-gray-600 mb-1">{event.description}</div>}
                                <div className="text-sm text-gray-700 flex flex-wrap gap-2">
                                  <span>⏱ {event.duration || '--'} minutes</span>
                                  <span>Location: {event.location === 'google_meet' ? 'Google Meet' : event.location_details}</span>
                                  {event.max_participants && <span>Max: {event.max_participants}</span>}
                                  {event.scheduled_time && <span>📅 {new Date(event.scheduled_time).toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>}
                                </div>
                              </button>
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
                        {!!selectedOneToOneEvent && (
                          <div className="mt-4 flex justify-center">
                            <button className="px-6 py-2  btn btn-primary">Book a meeting</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {template === 3 && (
                // Minimal template with animated background
                <div className="relative rounded-2xl shadow-lg p-6 flex flex-col items-center text-center min-h-[500px] overflow-hidden">
                  {/* Animated GIF background */}
                  <div className="absolute inset-0 pointer-events-none select-none z-0" style={{
                    background: `url(/images/${previewData.background || 'template_3_primary.gif'}) center/cover`, 
                    opacity: 0.18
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
                    <div className="text-base text-gray-600 mb-2">{about || "Welcome to my minimal profile!"}</div>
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
                              <button type="button" className="w-full rounded-xl border bg-white/50 p-4 shadow flex flex-col items-start transition hover:bg-gray-100 focus:outline-none">
                                <div className="font-semibold text-lg text-[#00223E]">{event.name}</div>
                                {event.description && <div className="text-gray-600 mb-1">{event.description}</div>}
                                <div className="text-sm text-gray-700 flex flex-wrap gap-2">
                                  <span>⏱ {event.duration || '--'} minutes</span>
                                  <span>Location: {event.location === 'google_meet' ? 'Google Meet' : event.location_details}</span>
                                  {event.max_participants && <span>Max: {event.max_participants}</span>}
                                  {event.scheduled_time && <span>📅 {new Date(event.scheduled_time).toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>}
                                </div>
                              </button>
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
                        {!!selectedOneToOneEvent && (
                          <div className="mt-4 flex justify-center">
                            <button className="px-6 py-2 rounded-xl bg-gray-900 text-white font-semibold shadow hover:bg-gray-800 transition">Book a meeting</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
} 