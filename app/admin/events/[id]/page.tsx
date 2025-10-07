'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { adminApi } from '@/lib/api';
import Link from 'next/link';

type BookingRow = {
  id: number;
  booker_name: string;
  booker_email: string;
  booker_phone?: string | null;
  selected_date: string;
  selected_time: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'rescheduled' | 'completed' | string;
  meet_link?: string | null;
  created_at: string;
};

type AdminEventDetail = {
  id: number;
  name: string;
  slug: string;
  duration: number;
  location: string;
  description?: string | null;
  creator?: { id: number; name: string; email: string };
  bookings?: BookingRow[];
};

export default function AdminEventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [eventData, setEventData] = useState<AdminEventDetail | null>(null);

  const id = Number(params?.id);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getEvent(id);
      setEventData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!id || Number.isNaN(id)) return;
    const t = setTimeout(() => load(), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!id || Number.isNaN(id)) {
    return (
      <div className="space-y-4">
        <div className="text-red-600">Invalid event id</div>
        <Link href="/admin/events" className="text-blue-600 underline">Back to events</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Event Bookings</h1>
          {eventData && (
            <p className="text-gray-600 mt-1">
              {eventData.name} · Owner: {eventData.creator?.name || '-'} · Location: {eventData.location}
            </p>
          )}
        </div>
        <div className="space-x-2">
          <Link href="/admin/events" className="px-3 py-2 rounded border">Back</Link>
        </div>
      </div>

      <div className="bg-white/70 backdrop-blur-md rounded-lg shadow-sm overflow-x-auto">
        <table className="min-w-[1200px] w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Booker</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Meet Link</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading && (
              <tr>
                <td colSpan={9} className="px-4 py-6 text-center text-gray-500">Loading...</td>
              </tr>
            )}
            {!loading && !eventData?.bookings?.length && (
              <tr>
                <td colSpan={9} className="px-4 py-6 text-center text-gray-500">No bookings found</td>
              </tr>
            )}
            {!loading && eventData?.bookings?.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-3 text-sm text-gray-700">{b.id}</td>
                <td className="px-4 py-3 text-sm text-gray-900">{b.booker_name}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{b.booker_email}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{b.booker_phone || '-'}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{(() => {
                  const v = b.selected_date;
                  if (!v) return '-';
                  const iso = new Date(v);
                  if (!isNaN(iso.getTime())) return iso.toISOString().slice(0,10);
                  return typeof v === 'string' ? v.slice(0,10) : '-';
                })()}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{b.selected_time}</td>
                <td className="px-4 py-3 text-sm">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${b.status === 'confirmed' ? 'bg-green-100 text-green-800' : b.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-800'}`}>
                    {b.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-blue-700">
                  {b.meet_link ? (
                    <a href={b.meet_link} target="_blank" rel="noreferrer" className="hover:underline">Open</a>
                  ) : '-'}
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">{new Date(b.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}


