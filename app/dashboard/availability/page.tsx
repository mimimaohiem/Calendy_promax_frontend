"use client";
import { useState, useEffect, useRef } from 'react';
import { availabilityApi } from '@/lib/api';

const daysOfWeek = [
  { label: 'Sun', name: 'Sunday', value: 0 },
  { label: 'Mon', name: 'Monday', value: 1 },
  { label: 'Tue', name: 'Tuesday', value: 2 },
  { label: 'Wed', name: 'Wednesday', value: 3 },
  { label: 'Thu', name: 'Thursday', value: 4 },
  { label: 'Fri', name: 'Friday', value: 5 },
  { label: 'Sat', name: 'Saturday', value: 6 },
];

const timezones = [
  { label: 'Asia/Bangkok (UTC+7)', value: 'Asia/Bangkok' },
  { label: 'America/Los_Angeles (UTC-8)', value: 'America/Los_Angeles' },
  { label: 'America/New_York (UTC-5)', value: 'America/New_York' },
  { label: 'Europe/Berlin (UTC+1)', value: 'Europe/Berlin' },
  { label: 'Asia/Kolkata (UTC+5:30)', value: 'Asia/Kolkata' },
  { label: 'UTC', value: 'UTC' },
];

// Validation helpers
function hasOverlap(ranges: { start: string; end: string }[]) {
  const sorted = [...ranges].sort((a, b) => a.start.localeCompare(b.start));
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].start >= sorted[i].end) return true;
    if (i > 0 && sorted[i].start < sorted[i - 1].end) return true;
  }
  return false;
}

interface Availability {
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
}

export default function AvailabilityPage() {
  const [tab, setTab] = useState('schedules');
  const [loading, setLoading] = useState(true);
  const [newDate, setNewDate] = useState('');
  const [newHoliday, setNewHoliday] = useState('');
  const isFirstRender = useRef(true);
  const [copiedRanges, setCopiedRanges] = useState<Array<{ start: string; end: string }> | null>(null);
  const [availability, setAvailability] = useState<Availability>({
    weekly: daysOfWeek.map(day => ({
      day: day.value,
      available: false,
      ranges: []
    })),
    date_specific: [],
    holidays: [],
    timezone: 'Asia/Bangkok'
  });
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      loadAvailability();
    }
  }, []);

  const loadAvailability = async () => {
    try {
      const response = await availabilityApi.get();
      if (response.status === 'success' && response.data) {
        // Merge API data with default weekly structure
        const apiData = response.data;
        const mergedWeekly = daysOfWeek.map(day => {
          const existingDay = apiData.weekly.find(d => d.day === day.value);
          return existingDay || {
            day: day.value,
            available: false,
            ranges: []
          };
        });

        setAvailability({
          ...apiData,
          weekly: mergedWeekly
        });
      } else {
        console.error('Failed to load availability:', response.message);
        setError(response.message || 'Failed to load availability');
      }
    } catch (error) {
      console.error('Failed to load availability:', error);
      setError('An error occurred while loading availability');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = (dayIdx: number) => {
    setAvailability(prev => ({
      ...prev,
      weekly: prev.weekly.map((d, i) =>
        i === dayIdx ? {
          ...d,
          available: !d.available,
          // Automatically add a default time range when toggling to available
          ranges: !d.available ? [{ start: '09:00', end: '17:00' }] : d.ranges
        } : d
      )
    }));
  };

  const handleRangeChange = (dayIdx: number, rangeIdx: number, field: 'start' | 'end', value: string) => {
    setAvailability(prev => ({
      ...prev,
      weekly: prev.weekly.map((d, i) =>
        i === dayIdx
          ? {
              ...d,
              ranges: d.ranges.map((r, j) =>
                j === rangeIdx ? { ...r, [field]: value } : r
              ),
            }
          : d
      )
    }));
  };

  const handleAddRange = (dayIdx: number) => {
    setAvailability(prev => ({
      ...prev,
      weekly: prev.weekly.map((d, i) =>
        i === dayIdx
          ? { ...d, ranges: [...d.ranges, { start: '09:00', end: '17:00' }] }
          : d
      )
    }));
  };

  const handleRemoveRange = (dayIdx: number, rangeIdx: number) => {
    setAvailability(prev => ({
      ...prev,
      weekly: prev.weekly.map((d, i) =>
        i === dayIdx
          ? { ...d, ranges: d.ranges.filter((_, j) => j !== rangeIdx) }
          : d
      )
    }));
  };

  const handleSave = async () => {
    try {
      const response = await availabilityApi.update(availability);
      if (response.status === 'success') {
        setSuccessMessage(response.message || 'Availability updated successfully');
      } else {
        setError(response.message || 'Failed to update availability');
      }
    } catch (error) {
      console.error('Failed to update availability:', error);
    }
  };

  const handleAddDate = () => {
    if (!newDate || availability.date_specific.some(d => d.date === newDate)) return;
    setAvailability(prev => ({
      ...prev,
      date_specific: [...prev.date_specific, { date: newDate, ranges: [{ start: '09:00', end: '17:00' }] }]
    }));
    setNewDate('');
  };

  const handleDateRangeChange = (dateIdx: number, rangeIdx: number, field: 'start' | 'end', value: string) => {
    setAvailability(prev => ({
      ...prev,
      date_specific: prev.date_specific.map((d, i) =>
        i === dateIdx
          ? {
              ...d,
              ranges: d.ranges.map((r, j) =>
                j === rangeIdx ? { ...r, [field]: value } : r
              ),
            }
          : d
      )
    }));
  };

  const handleAddDateRange = (dateIdx: number) => {
    setAvailability(prev => ({
      ...prev,
      date_specific: prev.date_specific.map((d, i) =>
        i === dateIdx
          ? { ...d, ranges: [...d.ranges, { start: '09:00', end: '17:00' }] }
          : d
      )
    }));
  };

  const handleRemoveDateRange = (dateIdx: number, rangeIdx: number) => {
    setAvailability(prev => ({
      ...prev,
      date_specific: prev.date_specific.map((d, i) =>
        i === dateIdx
          ? { ...d, ranges: d.ranges.filter((_, j) => j !== rangeIdx) }
          : d
      )
    }));
  };

  const handleRemoveDate = (dateIdx: number) => {
    setAvailability(prev => ({
      ...prev,
      date_specific: prev.date_specific.filter((_, i) => i !== dateIdx)
    }));
  };

  const handleCopyRanges = (dayIdx: number) => {
    const day = availability.weekly[dayIdx];
    if (day.available && day.ranges.length > 0) {
      setCopiedRanges(day.ranges);
    }
  };

  const handlePasteRanges = (dayIdx: number) => {
    if (copiedRanges) {
      setAvailability(prev => ({
        ...prev,
        weekly: prev.weekly.map((d, i) =>
          i === dayIdx ? {
            ...d,
            available: true,
            ranges: copiedRanges
          } : d
        )
      }));
      // Clear copied ranges after pasting
      setCopiedRanges(null);
    }
  };

  // Validation for weekly hours
  const weeklyErrors = availability.weekly.map(d => d.available && hasOverlap(d.ranges));
  // Validation for date-specific hours
  const dateSpecificErrors = availability.date_specific.map(d => hasOverlap(d.ranges));
  const hasAnyError = weeklyErrors.includes(true) || dateSpecificErrors.includes(true);

  return (
    <div className="max-w-2xl mx-auto py-10 px-4">
      <h1 className="text-2xl font-bold mb-6">Availability</h1>
      <div className="mb-6 flex items-center gap-4">
        <label className="font-medium">Timezone:</label>
        <select
          className="border rounded px-2 py-1"
          value={availability.timezone}
          onChange={e => setAvailability(prev => ({ ...prev, timezone: e.target.value }))}
        >
          {timezones.map(tz => (
            <option key={tz.value} value={tz.value}>{tz.label}</option>
          ))}
        </select>
      </div>
      <div className="flex border-b mb-6">
        <button className={`px-4 py-2 -mb-px border-b-2 ${tab === 'schedules' ? 'border-blue-600 text-blue-600 font-semibold' : 'border-transparent text-gray-500'}`} onClick={() => setTab('schedules')}>Schedules</button>
        <button className={`px-4 py-2 -mb-px border-b-2 ${tab === 'holidays' ? 'border-blue-600 text-blue-600 font-semibold' : 'border-transparent text-gray-500'}`} onClick={() => setTab('holidays')}>Holidays</button>
        <button className={`px-4 py-2 -mb-px border-b-2 ${tab === 'calendar' ? 'border-blue-600 text-blue-600 font-semibold' : 'border-transparent text-gray-500'}`} onClick={() => setTab('calendar')}>Calendar settings</button>
      </div>
      {tab === 'schedules' && (
        <div>
          <h2 className="text-lg font-semibold mb-4">Weekly hours</h2>
          {loading ? (
            <div className="py-10 text-center text-gray-500">Loading...</div>
          ) : (
            <>
              <div className="divide-y">
                {availability.weekly.map((d, i) => (
                  <div key={d.day} className="flex items-center py-3">
                    <span className="w-8 text-center font-bold text-blue-700">{daysOfWeek[i].label}</span>
                    {!d.available ? (
                      <>
                        <button className="ml-4 text-blue-600" onClick={() => handleToggle(i)}>+</button>
                        <span className="ml-2 text-gray-500">
                          {!d.available ? 'Unavailable' : 'Available'}
                        </span>
                        {copiedRanges && (
                          <button 
                            className="ml-2 text-green-600 text-sm" 
                            onClick={() => handlePasteRanges(i)}
                          >
                            Paste
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-2 ml-2">
                          {d.ranges.map((r, j) => (
                            <div key={j} className="flex items-center gap-1">
                              <input type="time" value={r.start} onChange={e => handleRangeChange(i, j, 'start', e.target.value)} className="border rounded px-1" />
                              <span>-</span>
                              <input type="time" value={r.end} onChange={e => handleRangeChange(i, j, 'end', e.target.value)} className="border rounded px-1" />
                              <button className="text-red-500" onClick={() => handleRemoveRange(i, j)}>&times;</button>
                            </div>
                          ))}
                          <button className="text-blue-600" onClick={() => handleAddRange(i)}>+</button>
                        </div>
                        {weeklyErrors[i] && <span className="ml-2 text-xs text-red-600">Invalid or overlapping time ranges</span>}
                        <div className="flex gap-2 ml-4">
                          <button className="text-gray-500" onClick={() => handleToggle(i)}>Available</button>
                          <button 
                            className="text-blue-600 text-sm" 
                            onClick={() => handleCopyRanges(i)}
                          >
                            Copy
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-2 text-xs text-gray-500">All times shown in <span className="font-medium">{timezones.find(tz => tz.value === availability.timezone)?.label}</span></div>

              {/* Date-specific hours section */}
              <div className="mt-10">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  Date-specific hours
                </h2>
                <div className="flex items-center gap-2 mb-4">
                  <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} className="border rounded px-2 py-1" />
                  <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={handleAddDate} type="button">Add</button>
                </div>
                {availability.date_specific.length === 0 && <div className="text-gray-500">No date-specific overrides.</div>}
                {availability.date_specific.map((d, i) => (
                  <div key={d.date} className="mb-4 border rounded p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">{d.date}</span>
                      <button className="text-red-500" onClick={() => handleRemoveDate(i)} type="button">Remove</button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {d.ranges.map((r, j) => (
                        <div key={j} className="flex items-center gap-1">
                          <input type="time" value={r.start} onChange={e => handleDateRangeChange(i, j, 'start', e.target.value)} className="border rounded px-1" />
                          <span>-</span>
                          <input type="time" value={r.end} onChange={e => handleDateRangeChange(i, j, 'end', e.target.value)} className="border rounded px-1" />
                          <button className="text-red-500" onClick={() => handleRemoveDateRange(i, j)} type="button">&times;</button>
                        </div>
                      ))}
                      <button className="text-blue-600" onClick={() => handleAddDateRange(i)} type="button">+</button>
                    </div>
                    {dateSpecificErrors[i] && <span className="text-xs text-red-600">Invalid or overlapping time ranges</span>}
                    <div className="mt-2 text-xs text-gray-500">All times shown in <span className="font-medium">{timezones.find(tz => tz.value === availability.timezone)?.label}</span></div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      {tab === 'holidays' && (
        <div className="py-8">
          <h2 className="text-lg font-semibold mb-4">Holidays</h2>
          <div className="flex items-center gap-2 mb-4">
            <input type="date" value={newHoliday} onChange={e => setNewHoliday(e.target.value)} className="border rounded px-2 py-1" />
            <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={() => {
              if (!newHoliday || availability.holidays.includes(newHoliday)) return;
              setAvailability(prev => ({ ...prev, holidays: [...prev.holidays, newHoliday] }));
              setNewHoliday('');
            }} type="button">Add</button>
          </div>
          {availability.holidays.length === 0 && <div className="text-gray-500">No holidays set.</div>}
          <ul>
            {availability.holidays.map((date, i) => (
              <li key={date} className="flex items-center gap-2 mb-2">
                <span className="font-medium">{date}</span>
                <button className="text-red-500" onClick={() => setAvailability(prev => ({ ...prev, holidays: prev.holidays.filter((_, idx) => idx !== i) }))} type="button">Remove</button>
                {availability.date_specific.some(d => d.date === date) && (
                  <span className="text-xs text-orange-600">Warning: Date-specific hours set for this holiday</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {tab !== 'schedules' && tab !== 'holidays' && (
        <div className="text-gray-400 py-10 text-center">Coming soon</div>
      )}

      {/* Save button moved outside of tabs */}
      <div className="mt-8 border-t pt-6">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-500">
            {hasAnyError && <span className="text-red-600">Please fix any errors before saving</span>}
          </div>
          <button 
            className="px-6 py-2 bg-blue-600 text-white rounded font-semibold disabled:opacity-50 disabled:cursor-not-allowed" 
            onClick={handleSave} 
            type="button" 
            disabled={loading || hasAnyError}
          >
            Save Changes
          </button>
        </div>
        {successMessage && <div className="mt-4 text-green-600 font-medium">{successMessage}</div>}
        {error && <div className="mt-4 text-red-600 font-medium">{error}</div>}
      </div>
    </div>
  );
} 