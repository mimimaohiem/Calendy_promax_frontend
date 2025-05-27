'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { bookingApi, eventTypeApi } from '@/lib/api';
import { Booking, EventType } from '@/types/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Loading, Button } from '@/components/common';
import { formatDate, formatTime } from '@/utils/date';
import Link from 'next/link';

export default function BookingDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [eventType, setEventType] = useState<EventType | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadBooking();
  }, [params.id]);

  const loadBooking = async () => {
    try {
      const bRes = await bookingApi.getOne(Number(params.id));
      if (bRes.status === 'success' && bRes.data) {
        const booking = bRes.data;
        setBooking(booking);

        const etRes = await eventTypeApi.getOne(booking.event_type_id);
        if (etRes.status === 'success' && etRes.data) {
          setEventType(etRes.data);
        } else {
          console.error('Failed to load event type:', etRes.message);
        }
      } else {
        console.error('Failed to load booking:', bRes.message);
      }
    } catch (error) {
      console.error('Failed to load booking:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loading size="lg" />
      </div>
    );
  }

  if (!booking) {
    return <div className="text-center text-red-500 py-12">Booking not found.</div>;
  }

  return (
    <div className="max-w-xl mx-auto py-10">
      <Card>
        <CardHeader>
          <CardTitle>Booking Details</CardTitle>
          <CardDescription>
            {eventType?.name} — {formatDate(new Date(booking.selected_date))} at {formatTime(booking.selected_time)}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div><span className="font-medium">Booker:</span> {booking.booker_name} ({booking.booker_email})</div>
          <div><span className="font-medium">Status:</span> {booking.status}</div>
          <div><span className="font-medium">Event Type:</span> {eventType?.name || booking.event_type_id}</div>
          <div><span className="font-medium">Location:</span> {eventType?.location}</div>
          <div><span className="font-medium">Duration:</span> {eventType?.duration} min</div>
          <div><span className="font-medium">Date:</span> {formatDate(new Date(booking.selected_date))}</div>
          <div><span className="font-medium">Time:</span> {formatTime(booking.selected_time)}</div>
          <div className="mt-4">
            <Link href={`/dashboard/event-types/${eventType?.id}`} className="text-primary-700 underline hover:text-primary-900 text-xs">
              View Event Type
            </Link>
          </div>
        </CardContent>
      </Card>
      <div className="mt-6 flex justify-end">
        <Button variant="secondary" onClick={() => router.back()}>Back</Button>
      </div>
    </div>
  );
} 