'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { setCookie, deleteCookie, getCookie } from 'cookies-next';
import { authApi } from '@/lib/api';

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
      // Prevent multiple executions
      if (isRedirecting) return;

      try {
        // Log the full URL for debugging
        console.log('Full callback URL:', window.location.href);
        
        // Get all parameters from URL
        const token = searchParams.get('token');
        const errorParam = searchParams.get('error');
        const message = searchParams.get('message');
        const status = searchParams.get('status');
        const action = searchParams.get('action');

        // Log all URL parameters for debugging
        console.log('All URL parameters:', {
          token: token ? 'present' : 'missing',
          error: errorParam,
          message,
          status,
          action,
          rawToken: token,
          rawUser: searchParams.get('user'),
          code: searchParams.get('code'),
          state: searchParams.get('state'),
        });

        if (errorParam) {
          console.error('Error from callback:', errorParam);
          setError(message || errorParam);
          setIsProcessing(false);
          return;
        }

        // Handle login action
        if (action === 'login' && token) {
          try {
            // Store token in cookie
            setCookie('token', token, { 
              maxAge: 60 * 60 * 24 * 7, // 7 days
              path: '/',
              secure: process.env.NODE_ENV === 'production',
              sameSite: 'lax'
            });

            // Get user data from API
            const response = await authApi.getUser();
            if (response.status === 'success' && response.data) {
              // Update auth context with user data from API
              updateUser(response.data);
              setSuccess('Login successful');

              // Get return URL from localStorage or default to dashboard
              const returnUrl = localStorage.getItem('returnUrl') || '/dashboard';
              localStorage.removeItem('returnUrl');

              // Remove isLinkingGoogle flag if it exists
              localStorage.removeItem('isLinkingGoogle');

              console.log('Login successful, redirecting to:', returnUrl);
              
              // Set redirecting flag
              setIsRedirecting(true);
              
              // Use replace instead of push to prevent back button issues
              router.replace(returnUrl);
            } else {
              setError('Failed to get user data');
              setIsProcessing(false);
            }
          } catch (error) {
            console.error('Error getting user data:', error);
            setError('Failed to get user data');
            setIsProcessing(false);
            return;
          }
        } else if (action === 'link') {
          // Handle linking action
          console.log('Handling Google linking callback...');
          const code = searchParams.get('code');
          const state = searchParams.get('state');
          const authToken = getCookie('token'); // Get auth token from cookie

          if (!code || !state) {
            console.error('Missing code or state for linking callback.');
            setError('Missing code or state for linking.');
            setIsProcessing(false);
            return;
          }

          if (!authToken) {
             console.error('Authentication token not found for linking.');
             setError('You must be logged in to link accounts.');
             setIsProcessing(false);
             // Optionally redirect to login if token is missing
             // router.replace('/login?from=/dashboard/settings');
             return;
          }

          try {
             // Make authenticated API call to backend linking endpoint
             // Use the new finalizeGoogleLinking function which sends a POST request
             const response = await authApi.finalizeGoogleLinking({ code, state });

             if (response.status === 'success') {
                console.log('Google account linked successfully.', response);
                setSuccess(response.message || 'Google account linked successfully!');
                // Update user data in context to reflect new auth provider
                const userResponse = await authApi.getUser();
                if (userResponse.status === 'success' && userResponse.data) {
                    updateUser(userResponse.data);
                }
                // Redirect to settings page after a short delay
                setTimeout(() => {
                    setIsRedirecting(true);
                    router.replace('/dashboard/settings');
                }, 2000); // Redirect after 2 seconds

             } else {
                console.error('Failed to link Google account:', response.message);
                setError(response.message || 'Failed to link Google account.');
                setIsProcessing(false);
             }
          } catch (err) {
             console.error('Error during Google linking API call:', err);
             setError('An error occurred during the linking process.');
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
        console.error('Error processing Google callback:', err);
        setError('Failed to process callback');
        setIsProcessing(false);
      }
    };

    handleCallback();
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
  );
} 