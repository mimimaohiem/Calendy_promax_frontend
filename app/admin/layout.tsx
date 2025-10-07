'use client';

import AdminHeader from '@/components/layout/AdminHeader';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-transparent">
      <div aria-hidden="true" className="fixed inset-0 -z-10 w-full h-full bg-cover bg-center" style={{backgroundImage: "url('/images/background_web_primary.jpg')"}} />

      <AdminHeader />

      <main className="mx-auto w-full max-w-[95vw] px-4 py-6">
        {children}
      </main>
    </div>
  );
}


