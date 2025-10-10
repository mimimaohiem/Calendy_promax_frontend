'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { setCookie, deleteCookie } from 'cookies-next';
import { authApi } from '@/lib/api';
import { ErrorBoundary } from 'react-error-boundary';

function ErrorFallback({ error, resetErrorBoundary }: { error: Error; resetErrorBoundary: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow-lg">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">Error</h2>
          <p className="mt-2 text-sm text-gray-600">{error.message}</p>
          <button
            onClick={resetErrorBoundary}
            className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
          >
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}

function GoogleCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { updateUser } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(true);
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    const handleCallback = async () => {
      if (isRedirecting) return;

      try {
        const token = searchParams.get('token');
        const errorParam = searchParams.get('error');
        const message = searchParams.get('message');
        const status = searchParams.get('status');
        const action = searchParams.get('action');

        if (errorParam) {
          // Handle specific error cases
          setError(message || errorParam);
          setIsProcessing(false);
          return;
        }

        if (action === 'login' && token) {
          try {
            // Store token in cookie
            const cookieOptions = {
              maxAge: 60 * 60 * 24 * 7, // 7 days
              path: '/',
              secure: process.env.NODE_ENV === 'production',
              sameSite: 'lax' as const
            };
            setCookie('token', token, cookieOptions);

            // Get user data from API with retry
            let retries = 3;
            let response;
            
            while (retries > 0) {
              try {
                response = await authApi.getUser();
                break;
              } catch (err) {
                retries--;
                if (retries === 0) throw err;
                await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second before retry
              }
            }

            if (response?.status === 'success' && response.data) {
              updateUser(response.data);
              const role = response.data.role;
              if (role) {
                setCookie('role', role, cookieOptions);
                try {
                  localStorage.setItem('role', role);
                } catch {
                  // ignore storage errors
                }
              } else {
                deleteCookie('role');
                try {
                  localStorage.removeItem('role');
                } catch {
                  // ignore storage errors
                }
              }
              setSuccess('Login successful');

              const returnUrl = localStorage.getItem('returnUrl') || '/dashboard';
              localStorage.removeItem('returnUrl');
              localStorage.removeItem('isLinkingGoogle');

              setIsRedirecting(true);
              router.replace(returnUrl);
            } else {
              throw new Error('Failed to get user data');
            }
          } catch (error) {
            console.error('Login error:', error);
            setError(error instanceof Error ? error.message : 'Failed to get user data');
            setIsProcessing(false);
          }
        } else if (status === 'success') {
          setSuccess(message || 'Operation completed successfully');
          setIsProcessing(false);
        } else {
          setError('Invalid callback parameters');
          setIsProcessing(false);
        }
      } catch (err) {
        console.error('Callback error:', err);
        setError(err instanceof Error ? err.message : 'Failed to process callback');
        setIsProcessing(false);
      }
    };

    const timeoutId = setTimeout(() => {
      if (isProcessing) {
        setError('Request timed out');
        setIsProcessing(false);
      }
    }, 30000); // 30 seconds timeout

    handleCallback();

    return () => clearTimeout(timeoutId);
  }, [searchParams, router, updateUser, isRedirecting]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow-lg">
          <div className="text-center">
            <h2 className="mt-6 text-3xl font-extrabold text-gray-900">Error</h2>
            <p className="mt-2 text-sm text-gray-600">{error}</p>
            <button
              onClick={() => router.replace('/dashboard')}
              className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow-lg">
          <div className="text-center">
            <h2 className="mt-6 text-3xl font-extrabold text-gray-900">Success</h2>
            <p className="mt-2 text-sm text-gray-600">{success}</p>
            <button
              onClick={() => router.replace('/dashboard')}
              className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow-lg">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">Processing</h2>
          <p className="mt-2 text-sm text-gray-600">Please wait while we complete your request...</p>
          <div className="mt-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow-lg">
            <div className="text-center">
              <h2 className="mt-6 text-3xl font-extrabold text-gray-900">Loading</h2>
              <p className="mt-2 text-sm text-gray-600">Please wait...</p>
              <div className="mt-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
              </div>
            </div>
          </div>
        </div>
      }>
        <GoogleCallbackContent />
      </Suspense>
    </ErrorBoundary>
  );
} 
