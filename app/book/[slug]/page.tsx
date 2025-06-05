'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { eventTypeApi } from '@/lib/api';
import { EventType } from '@/types/api';
import { Loading } from '@/components/common';

export default function BookingPage() {
  const params = useParams();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      loadEventType();
    }
  }, [params.slug]);

  const loadEventType = async () => {
    try {
      setIsLoading(true);
      const res = await eventTypeApi.getBySlug(params.slug as string);
      if (res.status === 'success' && res.data) {
        // Redirect based on event type
        if (res.data.type === 'one_on_one') {
          router.push(`/book/${params.slug}/one-to-one`);
        } else if (res.data.type === 'group') {
          router.push(`/book/${params.slug}/group`);
        }
      }
    } catch (error) {
      console.error('Failed to load event type:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <Loading />;
  }

  return null;
} 