import { useEffect, useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import { getBookingReviews } from '../api/review.api';
import type { BookingReviewsData, ReviewItem } from '../types/review.types';
import RateReviewModal from './RateReviewModal';

interface BookingReviewSectionProps {
  bookingId: string;
  targetName: string;
  targetRole: 'driver' | 'passenger';
  routeLabel: string;
}

function renderStars(count: number) {
  return (
    <div className="flex items-center gap-0.5 text-amber-400">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={13}
          className={
            n <= count ? 'fill-amber-400 text-amber-400' : 'text-[#39455c]'
          }
        />
      ))}
    </div>
  );
}

export default function BookingReviewSection({
  bookingId,
  targetName,
  targetRole,
  routeLabel,
}: BookingReviewSectionProps) {
  const [data, setData] = useState<BookingReviewsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    let isActive = true;

    getBookingReviews(bookingId)
      .then((res) => {
        if (isActive) setData(res);
      })
      .catch(() => {
        if (isActive) setData(null);
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [bookingId]);

  const handleSubmitted = (created: ReviewItem) => {
    setData((prev) => ({
      reviews: prev ? [created, ...prev.reviews] : [created],
      myReview: created,
      canReview: false,
    }));
  };

  if (isLoading || !data) {
    return null;
  }

  const receivedReview =
    data.reviews.find((review) => review.id !== data.myReview?.id) ?? null;

  return (
    <section className="space-y-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Star size={15} className="fill-amber-400 text-amber-400" />
            Trip Rating &amp; Reviews
          </h2>
          <p className="mt-0.5 text-xs text-[#929bad]">
            {data.canReview
              ? `Share your feedback for ${targetName} to help keep Ridezo trustworthy.`
              : 'Verified trip feedback for this completed journey.'}
          </p>
        </div>

        {data.canReview ? (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8b78ff] to-[#c084fc] px-4 py-2 text-xs font-bold text-white shadow-md transition hover:opacity-90"
          >
            <Star size={13} className="fill-white" />
            Rate {targetRole === 'driver' ? 'Driver' : 'Passenger'}
          </button>
        ) : data.myReview ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#36e0c0]/30 bg-[#36e0c0]/10 px-3 py-1 text-[11px] font-semibold text-[#36e0c0]">
            <CheckCircle2 size={12} />
            Review Submitted
          </span>
        ) : null}
      </div>

      {(data.myReview || receivedReview) && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.myReview && (
            <div className="space-y-2.5 rounded-xl border border-[#252e3e] bg-[#080b12] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#b6a8ff]">
                  Your Review
                </span>
                {renderStars(data.myReview.rating)}
              </div>

              {data.myReview.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {data.myReview.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[#8b78ff]/25 bg-[#8b78ff]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#d8d0ff]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-xs leading-relaxed text-[#c7cddd]">
                {data.myReview.comment || 'No written comment added.'}
              </p>
            </div>
          )}

          {receivedReview && (
            <div className="space-y-2.5 rounded-xl border border-[#252e3e] bg-[#080b12] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#36e0c0]">
                  Review Received
                </span>
                {renderStars(receivedReview.rating)}
              </div>

              {receivedReview.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {receivedReview.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[#36e0c0]/25 bg-[#36e0c0]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#36e0c0]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-xs leading-relaxed text-[#c7cddd]">
                {receivedReview.comment || 'No written comment added.'}
              </p>
            </div>
          )}
        </div>
      )}

      {isModalOpen && (
        <RateReviewModal
          bookingId={bookingId}
          targetName={targetName}
          targetRole={targetRole}
          routeLabel={routeLabel}
          onClose={() => setIsModalOpen(false)}
          onSubmitted={handleSubmitted}
        />
      )}
    </section>
  );
}
