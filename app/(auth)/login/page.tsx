'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/lib/api';
import { Button, Input } from '@/components/common';
import { Loading } from '@/components/common';
import { toast } from 'react-hot-toast';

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
      await login(email, password);
      router.push('/dashboard');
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
    <div className="min-h-screen flex">
      {/* Background Image */}
      <div className="hidden lg:block w-1/2 relative overflow-hidden" style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '50%',
        height: '100vh',
        zIndex: 0 // Đảm bảo nền nằm dưới nội dung
      }}>
        <div 
          className="absolute inset-0"
          style={{
            backgroundImage: `url('/images/backround.jpg')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            transition: 'transform 0.3s ease-out',
            transformOrigin: 'center center',
            willChange: 'transform' // Tối ưu hiệu suất animation
          }}
          onMouseMove={(e) => {
            const target = e.currentTarget;
            const rect = target.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            // Tính toán vị trí chuột (từ 0 đến 1)
            const mouseX = x / rect.width;
            const mouseY = y / rect.height;
            
            // Tính toán transform
            const scale = 1.2; // Mức độ zoom
            const translateX = (mouseX - 0.5) * 20; // Dịch chuyển ngang
            const translateY = (mouseY - 0.5) * 20; // Dịch chuyển dọc
            
            target.style.transform = `scale(${scale}) translate(${translateX}%, ${translateY}%)`;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1) translate(0, 0)';
          }}
        />
        <div className="absolute inset-0 bg-black/30" />
        <div className="absolute inset-0 flex flex-col justify-center items-center text-white p-12 z-10">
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
      </div>

      {/* Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 lg:ml-[50%]">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900">
              Welcome back
          </h2>
            <p className="mt-2 text-sm text-gray-600">
              Please sign in to your account
            </p>
            <p className="mt-2 text-sm text-gray-600">
              Don't have an account?{' '}
            <Link href="/register" className="font-medium text-indigo-600 hover:text-indigo-500">
                Sign up now
            </Link>
          </p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="email-address" className="sr-only">
                Email address
              </label>
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-4">
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-gray-50 text-gray-500">Or continue with</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading || googleLoginInitiated}
              className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M12.545,10.239v3.821h5.445c-0.712,2.315-2.647,3.972-5.445,3.972c-3.332,0-6.033-2.701-6.033-6.032s2.701-6.032,6.033-6.032c1.498,0,2.866,0.549,3.921,1.453l2.814-2.814C17.503,2.988,15.139,2,12.545,2C7.021,2,2.543,6.477,2.543,12s4.478,10,10.002,10c8.396,0,10.249-7.85,9.426-11.748L12.545,10.239z"
                />
              </svg>
              {loading ? 'Sign in with Google' : 'Sign in with Google'}
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
} 