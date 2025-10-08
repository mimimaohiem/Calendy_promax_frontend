'use client';

import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/api';

type Role = { id: number; name: 'admin' | 'user' | string };

type AdminUser = {
  id: number;
  name: string;
  email: string;
  user_name?: string | null;
  jobs?: string | null;
  status?: number;
  created_at: string;
  roles?: Role[];
};

type Paginated<T> = {
  current_page: number;
  data: T[];
  from: number | null;
  last_page: number;
  per_page: number;
  to: number | null;
  total: number;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<Paginated<AdminUser> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<string>('');
  const [perPage, setPerPage] = useState(20);

  const load = async (page = 1) => {
    setLoading(true);
    try {
      const res = await adminApi.getUsers({ page, per_page: perPage, search, role: role || undefined });
      setUsers(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => load(), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-3xl font-bold">Manage Users</h1>
        <div className="flex items-center gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email or username"
            className="border rounded px-3 py-2"
          />
          <select value={role} onChange={(e) => setRole(e.target.value)} className="border rounded px-3 py-2">
            <option value="">All roles</option>
            <option value="admin">Admin</option>
            <option value="user">User</option>
          </select>
          <button onClick={() => load(1)} className="px-4 py-2 bg-[#00223E] text-white rounded">Search</button>
        </div>
      </div>

      <div className="bg-white/70 backdrop-blur-md rounded-lg shadow-sm overflow-x-auto">
        <table className="min-w-[1200px] w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Username</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Jobs</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role(s)</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-gray-500">Loading...</td>
              </tr>
            )}
            {!loading && users?.data?.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-gray-500">No users found</td>
              </tr>
            )}
            {!loading && users?.data?.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 text-sm text-gray-700">{u.id}</td>
                <td className="px-4 py-3 text-sm text-gray-900 font-medium">{u.name}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{u.email}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{u.user_name || '-'}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{u.jobs || '-'}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{u.roles?.map(r => r.name).join(', ') || '-'}</td>
                <td className="px-4 py-3 text-sm">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${(u.status ?? 0) ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                    {(u.status ?? 0) ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-700">{new Date(u.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!!users && users.last_page > 1 && (
        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-600">Page {users.current_page} of {users.last_page}</div>
          <div className="space-x-2">
            <button
              disabled={users.current_page <= 1}
              onClick={() => load((users.current_page || 2) - 1)}
              className="px-3 py-2 rounded border disabled:opacity-50"
            >Prev</button>
            <button
              disabled={users.current_page >= users.last_page}
              onClick={() => load((users.current_page || 0) + 1)}
              className="px-3 py-2 rounded border disabled:opacity-50"
            >Next</button>
          </div>
        </div>
      )}
    </div>
  );
}


