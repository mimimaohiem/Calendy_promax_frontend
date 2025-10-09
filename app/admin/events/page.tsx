'use client';

import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/api';
import Link from 'next/link';

type Paginated<T> = {
  current_page: number;
  data: T[];
  from: number | null;
  last_page: number;
  per_page: number;
  to: number | null;
  total: number;
};

type AdminEvent = {
  id: number;
  name: string;
  slug: string;
  duration: number;
  location: string;
  location_details?: string | null;
  description?: string | null;
  status: boolean;
  created_at: string;
  scheduled_time?: string | null;
  type?: string | null;
  max_participants?: number | null;
  color?: string | null;
  banner?: string | null;
  is_paid?: boolean | number | null;
  price?: number | null;
  currency?: string | null;
  bank_name?: string | null;
  bank_account_name?: string | null;
  bank_account_number?: string | null;
  creator?: { id: number; name: string; email: string };
};

export default function AdminEventsPage() {
  const [events, setEvents] = useState<Paginated<AdminEvent> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [perPage, setPerPage] = useState(20);

  const load = async (page = 1) => {
    setLoading(true);
    try {
      const res = await adminApi.getEvents({ page, per_page: perPage, search });
      setEvents(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Avoid hydration mismatch by delaying fetch to client-only
    const t = setTimeout(() => load(), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Delete disabled per request

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Manage Events</h1>
        <div className="flex items-center space-x-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or creator"
            className="border rounded px-3 py-2"
          />
          <button onClick={() => load(1)} className="px-4 py-2 bg-[#00223E] text-white rounded">Search</button>
        </div>
      </div>

      <div className="bg-white/70 backdrop-blur-md rounded-lg shadow-sm overflow-x-auto">
        <table className="min-w-[1400px] w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Creator</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Slug</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bank</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-gray-500">Loading...</td>
              </tr>
            )}
            {!loading && events?.data?.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-gray-500">No events found</td>
              </tr>
            )}
            {!loading && events?.data?.map((ev) => (
              <tr key={ev.id}>
                <td className="px-4 py-3 text-sm text-gray-700">{ev.id}</td>
                <td className="px-4 py-3 text-sm text-gray-900 font-medium">{ev.name}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{ev.creator?.name || '-'}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{ev.type || '-'}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{ev.duration}m</td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  <div>{ev.location}</div>
                  {ev.location_details && (
                    <div className="text-xs text-gray-500 truncate max-w-[200px]">{ev.location_details}</div>
                  )}
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  <a className="text-blue-600 hover:underline" href={`/${ev.slug}`} target="_blank" rel="noreferrer">/{ev.slug}</a>
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  {ev.description ? (
                    <div className="text-xs text-gray-700 line-clamp-2 max-w-[320px]" title={ev.description}>
                      {ev.description}
                    </div>
                  ) : '-'}
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">{ev.price ? `${(ev.price || 0).toLocaleString()} ${ev.currency || ''}` : '-'}</td>
                <td className="px-4 py-3 text-sm text-gray-700">
                  {ev.bank_name ? (
                    <div className="space-y-0.5">
                      <div className="text-xs text-gray-700">{ev.bank_name}</div>
                      <div className="text-xs text-gray-500">{ev.bank_account_name}</div>
                      <div className="text-xs text-gray-500">{ev.bank_account_number}</div>
                    </div>
                  ) : '-'}
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">{new Date(ev.created_at).toLocaleString()}</td>
                <td className="px-4 py-3 text-sm">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${ev.status ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                    {ev.status ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right text-sm">
                  <div className="inline-flex space-x-2">
                    <Link href={`/admin/events/${ev.id}`} className="px-3 py-1.5 rounded border border-gray-300 text-gray-700 hover:bg-gray-100">View</Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {!!events && events.last_page > 1 && (
        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-600">Page {events.current_page} of {events.last_page}</div>
          <div className="space-x-2">
            <button
              disabled={events.current_page <= 1}
              onClick={() => load((events.current_page || 2) - 1)}
              className="px-3 py-2 rounded border disabled:opacity-50"
            >Prev</button>
            <button
              disabled={events.current_page >= events.last_page}
              onClick={() => load((events.current_page || 0) + 1)}
              className="px-3 py-2 rounded border disabled:opacity-50"
            >Next</button>
          </div>
        </div>
      )}
    </div>
  );
}


