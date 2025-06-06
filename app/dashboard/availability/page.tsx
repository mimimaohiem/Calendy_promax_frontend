"use client";
import { useState, useEffect, useRef } from 'react';
import { availabilityApi } from '@/lib/api';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/common';
import { Loading } from '@/components/common';
import { cn } from '@/utils/cn';
import toast from 'react-hot-toast';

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

function hasOverlappingRangesInAvailability(availability: Availability): { hasOverlap: boolean; day?: number; date?: string } {
  // Check weekly availability
  for (const day of availability.weekly) {
    if (day.available && hasOverlap(day.ranges)) {
      return { hasOverlap: true, day: day.day };
    }
  }

  // Check date-specific availability
  for (const dateData of availability.date_specific) {
    if (hasOverlap(dateData.ranges)) {
      return { hasOverlap: true, date: dateData.date };
    }
  }

  return { hasOverlap: false };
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

// Add time conversion functions
const convertToLocalTime = (time: string) => {
  return time; // Return the time as is
};

const convertToUTCTime = (time: string) => {
  return time; // Return the time as is
};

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
  const [notification, setNotification] = useState<{
    show: boolean;
    message: string;
    type: 'success' | 'error';
  }>({
    show: false,
    message: '',
    type: 'success'
  });

  // Add useEffect to handle notification timeout
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    if (notification.show) {
      timeoutId = setTimeout(() => {
        setNotification(prev => ({ ...prev, show: false }));
      }, 3000); // Hide after 3 seconds
    }
    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [notification.show]);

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
        setNotification({
          show: true,
          message: response.message || 'Failed to load availability',
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Failed to load availability:', error);
      setNotification({
        show: true,
        message: 'Data not found',
        type: 'error'
      });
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
      // Check for overlapping time ranges
      const overlapCheck = hasOverlappingRangesInAvailability(availability);
      if (overlapCheck.hasOverlap) {
        let message = 'Cannot save: Overlapping time ranges found';
        if (overlapCheck.day !== undefined) {
          const dayName = daysOfWeek.find(d => d.value === overlapCheck.day)?.name;
          message += ` in ${dayName}`;
        } else if (overlapCheck.date) {
          message += ` on ${overlapCheck.date}`;
        }
        setNotification({
          show: true,
          message,
          type: 'error'
        });
        return;
      }

      setLoading(true);
      const response = await availabilityApi.update(availability);
      if (response.status === 'success') {
        setNotification({
          show: true,
          message: 'Availability updated successfully',
          type: 'success'
        });
      } else {
        setNotification({
          show: true,
          message: response.message || 'Failed to update availability',
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Failed to update availability:', error);
      setNotification({
        show: true,
        message: 'An error occurred while updating availability',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddDate = () => {
    // Get today's date in local timezone
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const todayString = `${year}-${month}-${day}`;

    if (!newDate) {
      setNotification({
        show: true,
        message: 'Please select a date',
        type: 'error'
      });
      return;
    }

    // Compare dates in YYYY-MM-DD format
    if (newDate < todayString) {
      setNotification({
        show: true,
        message: 'Cannot select a date in the past',
        type: 'error'
      });
      return;
    }

    if (availability.date_specific.some(d => d.date === newDate)) {
      setNotification({
        show: true,
        message: 'This date has already been added',
        type: 'error'
      });
      return;
    }

    setAvailability(prev => {
      const newAvailability = {
        ...prev,
        date_specific: [...prev.date_specific, { date: newDate, ranges: [{ start: '09:00', end: '17:00' }] }]
      };

      // Check for overlapping ranges in the new date
      const dateData = newAvailability.date_specific[newAvailability.date_specific.length - 1];
      if (hasOverlap(dateData.ranges)) {
        setNotification({
          show: true,
          message: `Warning: Overlapping time ranges detected for ${dateData.date}. Changes will not be saved.`,
          type: 'error'
        });
      }

      return newAvailability;
    });
    setNewDate('');
  };

  const handleDateRangeChange = (dateIdx: number, rangeIdx: number, field: 'start' | 'end', value: string) => {
    setAvailability(prev => {
      const newAvailability = {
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
      };

      // Check for overlapping ranges in the modified date
      const dateData = newAvailability.date_specific[dateIdx];
      if (hasOverlap(dateData.ranges)) {
        setNotification({
          show: true,
          message: `Warning: Overlapping time ranges detected for ${dateData.date}. Changes will not be saved.`,
          type: 'error'
        });
      }

      return newAvailability;
    });
  };

  const handleAddDateRange = (dateIdx: number) => {
    setAvailability(prev => {
      const newAvailability = {
        ...prev,
        date_specific: prev.date_specific.map((d, i) =>
          i === dateIdx
            ? { ...d, ranges: [...d.ranges, { start: '09:00', end: '17:00' }] }
            : d
        )
      };

      // Check for overlapping ranges in the modified date
      const dateData = newAvailability.date_specific[dateIdx];
      if (hasOverlap(dateData.ranges)) {
        setNotification({
          show: true,
          message: `Warning: Overlapping time ranges detected for ${dateData.date}. Changes will not be saved.`,
          type: 'error'
        });
      }

      return newAvailability;
    });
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

  return (
    <div className="container mx-auto px-4 py-8">
      {loading ? (
        <div className="flex justify-center items-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-t-transparent" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Availability</h1>
              <p className="mt-1 text-sm text-gray-500">
                Set your available hours for meetings and events
              </p>
            </div>
            <Button
              onClick={handleSave}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Changes
            </Button>
          </div>

          {notification.show && (
            <div className={cn(
              "p-4 rounded-md",
              notification.type === 'success' ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"
            )}>
              {notification.message}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Weekly Schedule</CardTitle>
                <CardDescription>
                  Set your available hours for each day of the week
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {daysOfWeek.map((day, dayIdx) => {
                    const dayData = availability.weekly[dayIdx];
                    return (
                      <div key={day.value} className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                              <button 
                              type="button"
                              onClick={() => handleToggle(dayIdx)}
                              className={cn(
                                'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                                dayData.available ? 'bg-blue-600' : 'bg-gray-200'
                              )}
                            >
                              <span
                                className={cn(
                                  'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                                  dayData.available ? 'translate-x-5' : 'translate-x-0'
                                )}
                              />
                              </button>
                            <span className="text-sm font-medium text-gray-900">{day.name}</span>
                                </div>
                          {dayData.available && (
                            <div className="flex items-center space-x-2">
                              <button 
                                type="button"
                                onClick={() => handleCopyRanges(dayIdx)}
                                className="text-sm text-blue-600 hover:text-blue-500"
                              >
                                Copy
                              </button>
                              {copiedRanges && (
                                <button
                                  type="button"
                                  onClick={() => handlePasteRanges(dayIdx)}
                                  className="text-sm text-blue-600 hover:text-blue-500"
                                >
                                  Paste
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {dayData.available && (
                          <div className="ml-9 space-y-3">
                            {dayData.ranges.map((range, rangeIdx) => (
                              <div key={rangeIdx} className="flex items-center space-x-4">
                                <div className="flex items-center space-x-2">
                                  <input
                                    type="time"
                                    value={range.start}
                                    onChange={(e) => handleRangeChange(dayIdx, rangeIdx, 'start', e.target.value)}
                                    className="block w-32 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                                  />
                                  <span className="text-gray-500">to</span>
                                  <input
                                    type="time"
                                    value={range.end}
                                    onChange={(e) => handleRangeChange(dayIdx, rangeIdx, 'end', e.target.value)}
                                    className="block w-32 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveRange(dayIdx, rangeIdx)}
                                  className="text-gray-400 hover:text-gray-500"
                                >
                                  <svg
                                    className="h-5 w-5"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    xmlns="http://www.w3.org/2000/svg"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M6 18L18 6M6 6l12 12"
                                    />
                                  </svg>
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => handleAddRange(dayIdx)}
                              className="text-sm text-blue-600 hover:text-blue-500"
                            >
                              + Add another time slot
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Date-Specific Availability</CardTitle>
                <CardDescription>
                  Set specific dates with different availability
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="flex items-center space-x-4">
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="block w-48 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    />
                    <Button
                      onClick={handleAddDate}
                      disabled={!newDate}
                      className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      Add Date
                    </Button>
                  </div>

                  {availability.date_specific.map((dateData, dateIdx) => (
                    <div key={dateIdx} className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-medium text-gray-900">{dateData.date}</h3>
                        <button
                          type="button"
                          onClick={() => handleRemoveDate(dateIdx)}
                          className="text-gray-400 hover:text-gray-500"
                        >
                          <svg
                            className="h-5 w-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                    </div>

                      <div className="ml-4 space-y-3">
                        {dateData.ranges.map((range, rangeIdx) => (
                          <div key={rangeIdx} className="flex items-center space-x-4">
                            <div className="flex items-center space-x-2">
                              <input
                                type="time"
                                value={range.start}
                                onChange={(e) => handleDateRangeChange(dateIdx, rangeIdx, 'start', e.target.value)}
                                className="block w-32 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                              />
                              <span className="text-gray-500">to</span>
                              <input
                                type="time"
                                value={range.end}
                                onChange={(e) => handleDateRangeChange(dateIdx, rangeIdx, 'end', e.target.value)}
                                className="block w-32 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveDateRange(dateIdx, rangeIdx)}
                              className="text-gray-400 hover:text-gray-500"
                            >
                              <svg
                                className="h-5 w-5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M6 18L18 6M6 6l12 12"
                                />
                              </svg>
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => handleAddDateRange(dateIdx)}
                          className="text-sm text-blue-600 hover:text-blue-500"
                        >
                          + Add another time slot
                        </button>
                      </div>
                          </div>
                        ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Holidays</CardTitle>
                <CardDescription>
                  Set dates when you're not available
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="flex items-center space-x-4">
                    <input
                      type="date"
                      value={newHoliday}
                      onChange={(e) => setNewHoliday(e.target.value)}
                      className="block w-48 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    />
                    <Button
                      onClick={() => {
                        if (newHoliday && !availability.holidays.includes(newHoliday)) {
                          setAvailability(prev => ({
                            ...prev,
                            holidays: [...prev.holidays, newHoliday]
                          }));
                          setNewHoliday('');
                        }
                      }}
                      disabled={!newHoliday}
                      className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      Add Holiday
                    </Button>
                        </div>

                    <div className="flex flex-wrap gap-2">
                      {availability.holidays.map((holiday, idx) => (
                        <div
                          key={idx}
                          className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800"
                        >
                          {holiday}
                          <button
                            type="button"
                            onClick={() => {
                              setAvailability(prev => ({
                                ...prev,
                                holidays: prev.holidays.filter((_, i) => i !== idx)
                              }));
                            }}
                            className="ml-2 text-gray-400 hover:text-gray-500"
                          >
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
              </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Time Zone</CardTitle>
                  <CardDescription>
                    Set your local time zone
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <select
                    value={availability.timezone}
                    onChange={(e) => setAvailability(prev => ({ ...prev, timezone: e.target.value }))}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                  >
                    {timezones.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                </CardContent>
              </Card>
          </div>
        </div>
      )}
    </div>
  );
} 