import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { Toaster } from 'react-hot-toast';

export const metadata: Metadata = {
  title: "Liblot",
  description: "Modern scheduling platform for everyone",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className={`font-sans antialiased min-h-full`}>
        {/* Background overlay */}
        <div aria-hidden="true" className="fixed inset-0 -z-10 w-full h-full bg-cover bg-center" style={{backgroundImage: "url('/images/background_dashboard.png')"}} />
        <AuthProvider>
          <main className="relative min-h-screen">
          {children}
          </main>
          <Toaster 
            position="top-right" 
            toastOptions={{ 
              duration: 4000,
              style: {
                background: '#fff',
                color: '#363636',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
                borderRadius: '0.75rem',
                padding: '1rem',
              },
            }} 
          />
        </AuthProvider>
      </body>
    </html>
  );
}
