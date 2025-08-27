import type { Metadata } from "next";
import "./globals.css";
import { Raleway } from 'next/font/google'
import { AuthProvider } from "@/contexts/AuthContext";
import { Toaster } from 'react-hot-toast';

export const metadata: Metadata = {
  title: {
    default: "Liblot - Modern Scheduling Platform",
    template: "%s | Liblot"
  },
  description: "Liblot is a modern scheduling platform that connects people through real-time booking and seamless calendar integration. Book appointments, manage your time, and connect with others effortlessly.",
  keywords: ["scheduling", "booking", "calendar", "appointments", "meetings", "Google Calendar", "time management"],
  authors: [{ name: "Liblot Team" }],
  creator: "Liblot",
  publisher: "Liblot",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://liblot.com'),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://liblot.com',
    title: 'Liblot - Modern Scheduling Platform',
    description: 'Connect people through real-time booking and seamless calendar integration.',
    siteName: 'Liblot',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Liblot - Modern Scheduling Platform',
    description: 'Connect people through real-time booking and seamless calendar integration.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'YOUR_GOOGLE_VERIFICATION_CODE_HERE', // Thay bằng code từ Google Search Console
  },
};

const raleway = Raleway({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
  weight: ['300','400','500','700'],
  style: ['normal','italic']
})

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`h-full ${raleway.variable}`}>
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
