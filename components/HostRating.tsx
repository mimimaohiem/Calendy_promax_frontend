import { StarIcon } from '@heroicons/react/24/solid';
import { StarIcon as StarOutlineIcon } from '@heroicons/react/24/outline';

interface Rating {
  id: number;
  rating: number;
  comment: string;
  created_at: string;
  booker: {
    name: string;
  };
}

interface HostRatingProps {
  ratings: Rating[];
  averageRating: number;
  totalRatings: number;
}

export default function HostRating({ ratings, averageRating, totalRatings }: HostRatingProps) {
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-sm p-8">
        {/* Average Rating Section */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Host Rating</h2>
          <div className="flex items-center justify-center space-x-1 mb-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <div key={star}>
                {star <= Math.round(averageRating) ? (
                  <StarIcon className="h-8 w-8 text-yellow-400" />
                ) : (
                  <StarOutlineIcon className="h-8 w-8 text-gray-300" />
                )}
              </div>
            ))}
          </div>
          <p className="text-lg text-gray-600">
            {averageRating.toFixed(1)} out of 5 ({totalRatings} ratings)
          </p>
        </div>

        {/* Individual Ratings */}
        <div className="space-y-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">All Ratings</h3>
          {ratings.map((rating) => (
            <div key={rating.id} className="border-b border-gray-200 pb-6 last:border-0">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <div key={star}>
                      {star <= rating.rating ? (
                        <StarIcon className="h-5 w-5 text-yellow-400" />
                      ) : (
                        <StarOutlineIcon className="h-5 w-5 text-gray-300" />
                      )}
                    </div>
                  ))}
                </div>
                <span className="text-sm text-gray-500">
                  {new Date(rating.created_at).toLocaleDateString()}
                </span>
              </div>
              {rating.comment && (
                <p className="text-gray-700 mt-2">{rating.comment}</p>
              )}
              <p className="text-sm text-gray-500 mt-2">
                - {rating.booker.name}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
} 