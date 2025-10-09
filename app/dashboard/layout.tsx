'use client';

import Header from '@/components/layout/Header';
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/lib/api';
import ProfileCompletionModal from '@/components/ProfileCompletionModal';
import { useRouter } from 'next/navigation';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const router = useRouter();
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Chặn admin truy cập dashboard
    const role = localStorage.getItem('role');
    if (role === 'admin') {
      router.push('/admin');
      return;
    }

    const checkProfileCompletion = async () => {
      if (!user) return;

      try {
        const response = await authApi.checkProfileCompletion();
        if (response.data.status === 'success') {
          const { profile_completed } = response.data.data;
          if (!profile_completed) {
            setShowProfileModal(true);
          }
        }
      } catch (error) {
        console.error('Failed to check profile completion:', error);
      } finally {
        setLoading(false);
      }
    };

    checkProfileCompletion();
  }, [user, router]);

  return (
    <div className="min-h-screen bg-transparent">
      {/* Background overlay */}
      <div aria-hidden="true" className="fixed inset-0 -z-10 w-full h-full bg-cover bg-center" style={{backgroundImage: "url('/images/background_web_primary.jpg')"}} />
      
      {/* Header */}
      <Header />

      {/* Main content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>

      {/* Profile Completion Modal */}
      <ProfileCompletionModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
      />
    </div>
  );
} 