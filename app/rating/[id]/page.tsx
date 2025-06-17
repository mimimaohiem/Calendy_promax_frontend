'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { StarIcon } from '@heroicons/react/24/solid';
import { StarIcon as StarOutlineIcon } from '@heroicons/react/24/outline';
import { toast } from 'react-hot-toast';
import { ratingApi } from '@/lib/api';
import { ApiResponse } from '@/types/api';

export default function RatingPage() {
    const params = useParams();
    const router = useRouter();
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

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

    return (
        <div className="min-h-screen bg-gray-50 py-12">
            <div className="max-w-md mx-auto bg-white rounded-lg shadow-sm p-8">
                <h1 className="text-2xl font-semibold text-gray-900 mb-6 text-center">
                    Rate Your Experience
                </h1>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Rating Stars */}
                    <div className="flex justify-center space-x-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                className="focus:outline-none"
                            >
                                {star <= rating ? (
                                    <StarIcon className="h-8 w-8 text-yellow-400" />
                                ) : (
                                    <StarOutlineIcon className="h-8 w-8 text-gray-300" />
                                )}
                            </button>
                        ))}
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
                            placeholder="Share your experience..."
                        />
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? 'Submitting...' : 'Submit Rating'}
                    </button>
                </form>
            </div>
        </div>
    );
}