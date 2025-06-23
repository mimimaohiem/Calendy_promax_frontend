'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getCookie } from 'cookies-next';
import Link from 'next/link';
import Image from 'next/image';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const token = getCookie('token');
    if (token) {
      router.push('/dashboard');
    } else {
      router.push('/login');
    }
  }, [router]);

  return (
    <div className="relative isolate">
      {/* Background gradient */}
      <div className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80">
        <div className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-[#00223E] to-[#6D28D9] opacity-20 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]" />
      </div>

      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/30 backdrop-blur-md">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center">
              <span className="text-2xl font-bold text-[#00223E]">Liblot</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/login" className="text-gray-700 hover:text-gray-900 font-medium">
                Log in
              </Link>
              <Link href="/register" className="btn btn-primary">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="pt-24 pb-16 sm:pt-32 sm:pb-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-5xl font-bold tracking-tight text-gray-900 sm:text-7xl">
              Schedule meetings with ease
            </h1>
            <p className="mt-8 text-xl leading-8 text-gray-600 max-w-3xl mx-auto">
              The modern way to schedule meetings and events. No more back-and-forth emails. 
              Let your guests pick a time that works for them.
            </p>
            <div className="mt-12 flex items-center justify-center gap-x-8">
              <Link href="/register" className="btn btn-primary px-10 py-4 text-lg">
                Get Started
              </Link>
              <Link href="/login" className="text-base font-semibold leading-6 text-gray-900">
                Learn more <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {/* Feature Section */}
          <div className="mt-40 grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-3">
            <div className="main-glass p-8 rounded-2xl">
              <div className="h-14 w-14 rounded-full bg-[#00223E]/10 flex items-center justify-center mb-6">
                <svg className="h-7 w-7 text-[#00223E]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-2xl font-semibold text-gray-900">Smart Scheduling</h3>
              <p className="mt-4 text-lg text-gray-600">Let your guests pick the perfect time slot that works for everyone.</p>
            </div>

            <div className="main-glass p-8 rounded-2xl">
              <div className="h-14 w-14 rounded-full bg-[#00223E]/10 flex items-center justify-center mb-6">
                <svg className="h-7 w-7 text-[#00223E]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-2xl font-semibold text-gray-900">Time Zone Support</h3>
              <p className="mt-4 text-lg text-gray-600">Automatically handle time zones for your global team and clients.</p>
            </div>

            <div className="main-glass p-8 rounded-2xl">
              <div className="h-14 w-14 rounded-full bg-[#00223E]/10 flex items-center justify-center mb-6">
                <svg className="h-7 w-7 text-[#00223E]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-2xl font-semibold text-gray-900">Easy Integration</h3>
              <p className="mt-4 text-lg text-gray-600">Connect with your favorite calendar and video conferencing tools.</p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-transparent">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-2 gap-12 md:grid-cols-4">
            <div>
              <h3 className="text-base font-semibold text-gray-900">Product</h3>
              <ul className="mt-6 space-y-4">
                <li><a href="#" className="text-base text-gray-600 hover:text-gray-900">Features</a></li>
                <li><a href="#" className="text-base text-gray-600 hover:text-gray-900">Pricing</a></li>
                <li><a href="#" className="text-base text-gray-600 hover:text-gray-900">Integrations</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Company</h3>
              <ul className="mt-6 space-y-4">
                <li><a href="#" className="text-base text-gray-600 hover:text-gray-900">About</a></li>
                <li><a href="#" className="text-base text-gray-600 hover:text-gray-900">Blog</a></li>
                <li><a href="#" className="text-base text-gray-600 hover:text-gray-900">Careers</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Resources</h3>
              <ul className="mt-6 space-y-4">
                <li><a href="#" className="text-base text-gray-600 hover:text-gray-900">Documentation</a></li>
                <li><a href="#" className="text-base text-gray-600 hover:text-gray-900">Help Center</a></li>
                <li><a href="#" className="text-base text-gray-600 hover:text-gray-900">API</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Legal</h3>
              <ul className="mt-6 space-y-4">
                <li><a href="#" className="text-base text-gray-600 hover:text-gray-900">Privacy</a></li>
                <li><a href="#" className="text-base text-gray-600 hover:text-gray-900">Terms</a></li>
                <li><a href="#" className="text-base text-gray-600 hover:text-gray-900">Security</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-gray-200/50">
            <p className="text-base text-gray-500 text-center">© 2024 Liblot. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
