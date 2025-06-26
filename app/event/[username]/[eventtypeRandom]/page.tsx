'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { eventTypeApi } from '@/lib/api';
import { Loading } from '@/components/common';

export default function BookingRedirectPage() {
  const params = useParams();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      loadEventType();
    }
    // eslint-disable-next-line
  }, [params.username, params.eventtypeRandom]);

  const loadEventType = async () => {
    try {
      setIsLoading(true);
      const slug = `${params.username}/${params.eventtypeRandom}`;
      const res = await eventTypeApi.getBySlug(slug);
      if (res.status === 'success' && res.data) {
        if (res.data.type === 'one_on_one') {
          router.replace(`/event/${params.username}/${params.eventtypeRandom}/one-to-one`);
        } else if (res.data.type === 'group') {
          router.replace(`/event/${params.username}/${params.eventtypeRandom}/group`);
        }
      }
    } catch (error) {
      // handle error (show not found, etc.)
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <Loading />;
  return null;
} 