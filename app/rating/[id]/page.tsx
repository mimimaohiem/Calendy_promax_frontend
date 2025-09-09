'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { StarIcon } from '@heroicons/react/24/solid';
import { StarIcon as StarOutlineIcon } from '@heroicons/react/24/outline';
import { toast } from 'react-hot-toast';
import { ratingApi, bookingApi } from '@/lib/api';
import { ApiResponse, Booking } from '@/types/api';
import { Loading } from '@/components/common';

export default function RatingPage() {
    const params = useParams();
    const router = useRouter();
    const [booking, setBooking] = useState<Booking | null>(null);
    const [hasRating, setHasRating] = useState(false);
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || "http://localhost";

    useEffect(() => {
        loadBookingDetails();
    }, []);

    const loadBookingDetails = async () => {
        try {
            setIsLoading(true);
            const response = await bookingApi.getForRating(params.id as string);
            
            if (response.status === 'success' && response.data) {
                setBooking(response.data.booking);
                setHasRating(response.data.has_rating);
                
                if (response.data.has_rating) {
                    toast.error('You have already rated this booking');
                    router.push('/dashboard');
                }
            } else {
                setError('Failed to load booking details');
            }
        } catch (error: any) {
            console.error('Error loading booking details:', error);
            const errorMessage = error.response?.data?.message || 'Failed to load booking details';
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (rating === 0) {
            toast.error('Please select a rating');
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await ratingApi.submit(params.id as string, { rating, comment });
            if (response.status === 'error' && response.message) {
                toast.error(response.message);
                return;
            }
            toast.success('Thank you for your feedback!');
            router.push('/dashboard');
        } catch (error: any) {
            console.error('Error submitting rating:', error);
            const errorMessage = error.response?.data?.message || 'Failed to submit rating. Please try again.';
            toast.error(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) {
        return (
      

            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <Loading size="lg" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="text-red-500 text-xl mb-4">{error}</div>
                    <button
                        onClick={() => router.push('/dashboard')}
                        className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    if (!booking) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="text-gray-500 text-xl mb-4">Booking not found</div>
                    <button
                        onClick={() => router.push('/dashboard')}
                        className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const formatTime = (timeString: string) => {
        return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    };

    const emojiSteps = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    const emojiMap: Record<number, string> = {
        0: '💀',
        10: '😫',
        20: '😣',
        30: '😞',
        40: '😕',
        50: '😐',
        60: '🙂',
        70: '😊',
        80: '😀',
        90: '😍',
        100: '🤩',
    };

    const getEmojiForRating = (value: number) => {
        const nearest = Math.min(100, Math.max(0, Math.round(value / 10) * 10));
        return emojiMap[nearest] ?? '😐';
    };

    const getThumbUrl = (value: number) => {
        const emoji = getEmojiForRating(value);
        const svg = `
<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36'>
  <rect width='36' height='36' rx='18' fill='white'/>
  <text x='50%' y='56%' font-size='22' text-anchor='middle' dominant-baseline='middle'>${emoji}</text>
  <rect x='0.5' y='0.5' width='35' height='35' rx='17.5' fill='none' stroke='%23228be6' stroke-width='1'/>
</svg>`;
        const encoded = encodeURIComponent(svg);
        return `url("data:image/svg+xml;utf8,${encoded}")`;
    };

    return (
        <div className="min-h-screen bg-gray-50 py-12">
            <style jsx>{`
                .slider::-webkit-slider-thumb {
                    appearance: none;
                    height: 36px;
                    width: 36px;
                    border-radius: 50%;
                    background-color: transparent;
                    background-image: var(--thumb-url);
                    background-repeat: no-repeat;
                    background-position: center;
                    background-size: contain;
                    cursor: pointer;
                    border: none;
                    box-shadow: none;
                }
                .slider::-moz-range-thumb {
                    height: 36px;
                    width: 36px;
                    border-radius: 50%;
                    background-color: transparent;
                    background-image: var(--thumb-url);
                    background-repeat: no-repeat;
                    background-position: center;
                    background-size: contain;
                    cursor: pointer;
                    border: none;
                    box-shadow: none;
                }
            `}</style>
            <div className="max-w-2xl mx-auto px-4">
                {/* Booking Details Card */}
                <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                    <h1 className="text-2xl font-semibold text-gray-900 mb-6 text-center">
                        Rate Your Experience
                    </h1>

                    {/* Event Type Info */}
                    <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-start space-x-4">
                            {booking.event_type.banner && (
                                <img
                                    src={`${apiUrl}/assets/uploads/event-types/${booking.event_type.banner}`} 
                                    alt={booking.event_type.name}
                                    className="w-16 h-16 rounded-lg object-cover"
                                />
                            )}
                            <div className="flex-1">
                                <h3 className="text-lg font-semibold text-gray-900">
                                    {booking.event_type.title || booking.event_type.name}
                                </h3>
                                {booking.event_type.description && (
                                    <p className="text-gray-600 mt-1">{booking.event_type.description}</p>
                                )}
                                <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                                    <span>Duration: {booking.event_type.duration} minutes</span>
                                    {booking.event_type.location === 'google_meet' ? (
                                        booking.meet_link ? (
                                            <div className="flex flex-col space-y-1 mt-2">
                                                <span className="text-gray-600">Meeting:</span>
                                                <a
                                                    // href={booking.meet_link}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="font-medium text-blue-600 hover:text-blue-800 break-all"
                                                >
                                                    Google meeting
                                                </a>
                                            </div>
                                        ) : booking.event_type.location_details ? (
                                            <div className="flex flex-col space-y-1 mt-2">
                                                <span className="text-gray-600">Meeting Info:</span>
                                                <span className="font-medium break-all">{booking.event_type.location_details}</span>
                                            </div>
                                        ) : null
                                    ) : booking.event_type.location_details ? (
                                        <div className="flex flex-col space-y-1 mt-2">
                                            <span className="text-gray-600">Location:</span>
                                            <span className="font-medium break-all">{booking.event_type.location_details}</span>
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Host Info */}
                    <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                        <h4 className="font-medium text-gray-900 mb-3">Host Information</h4>
                        <div className="flex items-center space-x-3">
                            {booking.creator?.avatar ? (
                                <img
                                src={`${apiUrl}/assets/uploads/users/avatars/${booking.creator?.avatar}`} 
                                    alt={booking.creator.name}
                                    className="w-12 h-12 rounded-full object-cover"
                                />
                            ) : (
                                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                                    {booking.creator?.name?.charAt(0).toUpperCase() || 'H'}
                                </div>
                            )}
                            <div>
                                <p className="font-medium text-gray-900">{booking.creator?.name || 'Unknown Host'}</p>
                                {booking.creator?.jobs && (
                                    <p className="text-sm text-gray-600">{booking.creator.jobs}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Booking Details */}
                    <div className="mb-6 p-4 bg-green-50 rounded-lg">
                        <h4 className="font-medium text-gray-900 mb-3">Booking Details</h4>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-600">Date:</span>
                                <span className="font-medium">{formatDate(booking.selected_date)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-600">Time:</span>
                                <span className="font-medium">{formatTime(booking.selected_time)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-600">Status:</span>
                                <span className={`font-medium capitalize ${
                                    booking.status === 'completed' ? 'text-green-600' :
                                    booking.status === 'cancelled' ? 'text-red-600' :
                                    'text-blue-600'
                                }`}>
                                    {booking.status}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Rating Form */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Rating Slider with Emoji Thumb Overlay */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-3">
                                Drag to rate your experience (0–100)
                            </label>
                            <div className="px-4">
                                <div className="relative">
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={rating}
                                        onChange={(e) => setRating(parseInt(e.target.value))}
                                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                                        style={{
                                            background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${rating}%, #e5e7eb ${rating}%, #e5e7eb 100%)`,
                                            // @ts-ignore - CSS var for custom thumb image
                                            ['--thumb-url' as any]: getThumbUrl(rating),
                                        }}
                                    />
                                </div>
                                <div className="flex justify-between text-xs text-gray-500 mt-1">
                                    <span>0</span>
                                    <span>25</span>
                                    <span>50</span>
                                    <span>75</span>
                                    <span>100</span>
                                </div>
                            </div>
                            {rating > 0 && (
                                <div className="text-center mt-4">
                                    <div className="text-3xl font-bold text-blue-600 mb-2">{rating}/100</div>
                                    <p className="text-sm text-gray-600">
                                        {rating >= 90 && 'Excellent'}
                                        {rating >= 80 && rating < 90 && 'Very Good'}
                                        {rating >= 70 && rating < 80 && 'Good'}
                                        {rating >= 60 && rating < 70 && 'Fair'}
                                        {rating >= 50 && rating < 60 && 'Average'}
                                        {rating >= 30 && rating < 50 && 'Below Average'}
                                        {rating >= 10 && rating < 30 && 'Poor'}
                                        {rating > 0 && rating < 10 && 'Very Poor'}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Comment */}
                        <div>
                            <label htmlFor="comment" className="block text-sm font-medium text-gray-700 mb-2">
                                Your Feedback (Optional)
                            </label>
                            <textarea
                                id="comment"
                                rows={4}
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                                placeholder="Share your experience, suggestions, or any comments..."
                                maxLength={1000}
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                {comment.length}/1000 characters
                            </p>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {isSubmitting ? 'Submitting...' : 'Submit Rating'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}