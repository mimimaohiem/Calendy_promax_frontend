'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/lib/api';
import { Button, Input } from '@/components/common';
import { Loading } from '@/components/common';
import { toast } from 'react-hot-toast';
import Head from 'next/head';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoginInitiated, setGoogleLoginInitiated] = useState(false);

  useEffect(() => {
    // Check URL parameters for verification status
    const searchParams = new URLSearchParams(window.location.search);
    const verified = searchParams.get('verified');
    const error = searchParams.get('error');

    if (verified === 'true') {
      toast.success('Email verified successfully! You can now login.', {
        duration: 10000
      });
    } else if (error === 'user_not_found') {
      toast.error('User not found. Please register first.', {
        duration: 10000
      });
    } else if (error === 'already_verified') {
      toast('Your email is already verified. Please login.', {
        duration: 10000
      });
    }

    // Clean up URL parameters
    if (verified || error) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { user, token } = await login(email, password);
      
      // Sau khi login, fetch lại /user để chắc chắn có role từ backend
      let resolvedUser = user;
      try {
        const me = await authApi.getUser();
        if (me.status === 'success' && me.data) {
          resolvedUser = me.data as any;
        }
      } catch {}
      
      // Lưu trữ cho trang /admin đang kiểm tra localStorage
      try {
        localStorage.setItem('token', token);
        if ((resolvedUser as any)?.role) {
          localStorage.setItem('role', (resolvedUser as any).role as string);
        }
      } catch {}
      
      // Check for returnUrl in query params first
      const searchParams = new URLSearchParams(window.location.search);
      const returnUrl = searchParams.get('returnUrl');

      if (returnUrl) {
        router.push(decodeURIComponent(returnUrl));
      } else if ((resolvedUser as any)?.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/dashboard');
      }
    } catch (err: any) {
      console.error('Login error:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Login failed';

      // Handle account not activated error
      if (err.response?.status === 403 && errorMessage.includes('not activated')) {
        setError('Your account is not activated. Please check your email for the verification link.');
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    
    if (googleLoginInitiated) {
      return;
    }
    setGoogleLoginInitiated(true);
    setLoading(true);

    try {
      const response = await authApi.googleLogin();
      if (response.status === 'success' && response.data?.url) {
        window.location.href = response.data.url;
      } else {
        setError(response.message || 'Failed to initiate Google login');
        setGoogleLoginInitiated(false);
      }
    } catch (err: any) {
      console.error('Error initiating Google login:', err);
      setError(err.response?.data?.message || 'Failed to initiate Google login');
      setGoogleLoginInitiated(false);
    } finally {
      if (!googleLoginInitiated || error) {
        setLoading(false);
      }
    }
  };

  return (
    <>
      <Head>
        <link rel="canonical" href="https://liblot.com/login" />
      </Head>
      <div 
        className="min-h-screen flex flex-col lg:flex-row bg-cover bg-center"
        style={{ backgroundImage: "url('/images/background_web_primary.jpg')" }}
      >
        {/* Remove Background layer for desktop - reveals dashboard background */}
        {/* <div aria-hidden="true" className="hidden lg:block absolute inset-0 -z-10 w-full h-full bg-cover bg-center" style={{backgroundImage: "url('/images/background_dashboard.png')"}} /> */}

        {/* Left Column (Desktop Only - Transparent background, content from previous image section) */}
        <div className="hidden lg:flex w-1/2 flex-col items-center justify-center bg-transparent text-black p-12 relative z-10">
          <h1 className="text-5xl font-bold mb-6">Liblot</h1>
          <p className="text-xl text-center max-w-md mb-8">
            Your all-in-one solution for managing appointments, events, and schedules with ease.
          </p>
          <div className="space-y-4 text-center">
            <div className="flex items-center justify-center space-x-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>Smart Scheduling</span>
            </div>
            <div className="flex items-center justify-center space-x-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Time Management</span>
            </div>
            <div className="flex items-center justify-center space-x-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span>Team Collaboration</span>
            </div>
          </div>
        </div>

        {/* Mobile Header - Visible only on small screens */}
        <div className="lg:hidden w-full text-center py-8 px-4 mt-8 relative z-10">
          <h1 className="text-4xl font-bold text-black mb-4">Liblot</h1>
          <p className="text-lg text-black max-w-md mx-auto">
            Your all-in-one solution for managing appointments, events, and schedules with ease.
          </p>
        </div>

        {/* Login Form (Right Column on Desktop, Main Content on Mobile) */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8 relative z-10">
          <div className="w-full max-w-md space-y-8 bg-white rounded-2xl p-8 shadow-lg">
            <div className="text-center">
              <h2 className="text-3xl font-bold tracking-tight text-gray-900">
                Welcome back
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Please sign in to your account
              </p>
              <p className="mt-2 text-sm text-gray-600">
                Don't have an account?{' '}
                <Link href="/register" className="font-medium text-[#00223E] hover:text-[#6D28D9]">
                  Sign up now
                </Link>
              </p>
            </div>
            <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
              {error && (
                <div className="rounded-lg bg-red-50 p-4 border border-red-200">
                  <div className="text-sm text-red-700">{error}</div>
                </div>
              )}
              <div className="space-y-4">
                <div>
                  <label htmlFor="email-address" className="block text-sm font-medium text-gray-700 mb-1">
                    Email address
                  </label>
                  <input
                    id="email-address"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className="input"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    className="input"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary w-full py-3"
                >
                  {loading ? 'Signing in...' : 'Sign in'}
                </button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-gray-500">Or continue with</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading || googleLoginInitiated}
                  className="btn btn-secondary w-full py-3"
                >
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  Continue with Google
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
} 