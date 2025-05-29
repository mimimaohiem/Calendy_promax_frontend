'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { setCookie, deleteCookie } from 'cookies-next';

export default function GoogleCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { handleSocialLogin } = useAuth();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const token = searchParams.get('token');
        const userData = searchParams.get('user');

        if (!token || !userData) {
          console.error('Missing token or user data');
          router.push('/login?error=missing_data');
          return;
        }

        // Validate token format
        if (!token.includes('|')) {
          console.error('Invalid token format');
          router.push('/login?error=invalid_token_format');
          return;
        }

        try {
          // Decode user data from base64
          const user = JSON.parse(atob(userData));
          console.log('Decoded user data:', user);

          // Use handleSocialLogin to set both token and user data
          handleSocialLogin(token, user);
          router.push('/dashboard');
        } catch (error) {
          console.error('Error decoding user data:', error);
          router.push('/login?error=invalid_user_data');
        }
      } catch (error) {
        console.error('Error handling Google callback:', error);
        router.push('/login?error=google_login_failed');
      }
    };

    handleCallback();
  }, [searchParams, handleSocialLogin, router]);

  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-semibold mb-4">Processing login...</h1>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
      </div>
    </div>
  );
} 