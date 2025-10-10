'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { bookingApi } from '@/lib/api';
import { Loading } from '@/components/common';

function ConfirmBookingContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleConfirm = async () => {
    if (isProcessing) return;
    
    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      setMessage('Missing token');
      return;
    }

    try {
      setIsProcessing(true);
      setStatus('loading');
      const res = await bookingApi.confirmByToken(token);
      if (res.status === 'success') {
        setStatus('success');
        setMessage(res.message || 'Confirmation successful.');
      } else {
        setStatus('error');
        setMessage(res.message || 'Confirmation failed');
      }
    } catch (e: any) {
      setStatus('error');
      setMessage(e?.response?.data?.message || e?.response?.data?.errors?.message || 'Confirmation failed');
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    // Auto-confirm on page load
    handleConfirm();
  }, [searchParams]);

  if (status === 'loading' || status === 'idle') {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loading size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto py-12 px-4">
      <div className={`rounded-lg border p-6 ${status === 'success' ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
        <h1 className="text-2xl font-semibold mb-2">{status === 'success' ? 'Confirmed' : 'Error'}</h1>
        <p className="text-base">{message}</p>
        <div className="mt-6 space-x-3">
          <button
            onClick={() => router.push('/')} 
            className="btn btn-primary"
          >
            Go to Home
          </button>
          {status === 'error' && (
            <button
              onClick={handleConfirm}
              disabled={isProcessing}
              className="btn btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? 'Retrying...' : 'Try Again'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ConfirmBookingPage() {
  return (
    <Suspense fallback={
      <div className="flex h-[60vh] items-center justify-center">
        <Loading size="lg" />
      </div>
    }>
      <ConfirmBookingContent />
    </Suspense>
  );
}


