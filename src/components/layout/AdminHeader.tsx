'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/utils/cn';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useRef, useState } from 'react';

const adminNav = [
  { name: 'Events', href: '/admin/events', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
  { name: 'Bookings', href: '/admin/bookings', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
  { name: 'Liblink', href: '/admin/liblink', icon: 'M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1' },
  { name: 'Users', href: '/admin/users', icon: 'M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87M16 7a4 4 0 11-8 0 4 4 0 018 0z' },
];

export default function AdminHeader() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && event.target instanceof Node && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <nav className="bg-gray-200 backdrop-blur-md border-b border-gray-300 sticky top-0 z-50">
      <div className="mx-auto w-full max-w-[95vw] px-4">
        <div className="flex h-16 justify-between items-center">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link href="/admin/events" className="text-2xl font-bold text-[#00223E]">
              Admin
            </Link>
          </div>

          {/* Navigation */}
          <div className="flex-1 mx-4 overflow-x-auto whitespace-nowrap scrollbar-hide">
            <div className="inline-flex space-x-4 py-2">
              {adminNav.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    'inline-flex items-center px-3 py-2 text-sm font-medium rounded-full transition-all duration-200',
                    pathname === item.href
                      ? 'bg-[#00223E]/10 text-[#00223E]'
                      : 'text-gray-600 hover:bg-gray-300 hover:text-gray-900'
                  )}
                >
                  <svg className="mr-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={item.icon} />
                  </svg>
                  {item.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Avatar & Logout */}
          <div className="flex-shrink-0 flex items-center" ref={dropdownRef}>
            <div className="relative">
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="flex items-center focus:outline-none"
              >
                <div className="h-10 w-10 rounded-full overflow-hidden bg-[#00223E]/10 flex items-center justify-center text-[#00223E] font-medium ring-2 ring-white cursor-pointer hover:bg-[#00223E]/20 transition-colors">
                  {user?.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`${apiUrl}/assets/uploads/users/avatars/${user?.avatar || 'default-avatar.jpg'}`} alt={user?.name || 'User'} className="h-full w-full object-cover" />
                  ) : (
                    <span>{(user?.name || 'A').slice(0,1).toUpperCase()}</span>
                  )}
                </div>
              </button>

              {isDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50">
                  <div className="px-4 py-2 text-sm text-gray-700">{user?.name}</div>
                  <button
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={logout}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}


