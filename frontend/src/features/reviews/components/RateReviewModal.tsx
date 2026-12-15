import { useEffect, useState, type FormEvent } from 'react';
import { LoaderCircle, Star, X } from 'lucide-react';
import { createReview } from '../api/review.api';
import {
  DRIVER_REVIEW_TAGS,
  PASSENGER_REVIEW_TAGS,
  RATING_LABELS,
} from '../constants/review.constants';
import type { ReviewItem } from '../types/review.types';

interface RateReviewModalProps {
  bookingId: string;
  targetName: string;
  targetRole: 'driver' | 'passenger';
  routeLabel: string;
  onClose: () => void;
  onSubmitted: (review: ReviewItem) => void;
}

export default function RateReviewModal({
  bookingId,
  targetName,
  targetRole,
  routeLabel,
  onClose,
  onSubmitted,
}: RateReviewModalProps) {
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const availableTags =
    targetRole === 'driver' ? DRIVER_REVIEW_TAGS : PASSENGER_REVIEW_TAGS;
  const activeRating = hoveredRating || rating;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSubmitting, onClose]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => {
      if (prev.includes(tag)) {
        return prev.filter((item) => item !== tag);
      }
      if (prev.length >= 5) {
        return prev;
      }
      return [...prev, tag];
    });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setError('');

    try {
      const created = await createReview({
        bookingId,
        rating,
        tags: selectedTags,
        ...(comment.trim() ? { comment: comment.trim() } : {}),
      });

      onSubmitted(created);
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit review. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Rate ${targetName}`}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#252e3e] bg-[#111722] text-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#252e3e] bg-[#080b12] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#b6a8ff]">
              Rate your {targetRole}
            </p>
            <h2 className="mt-0.5 truncate text-base font-bold text-white">
              {targetName}
            </h2>
            <p className="mt-0.5 truncate text-xs text-[#929bad]">
              {routeLabel}
            </p>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close review modal"
            className="cursor-pointer rounded-lg p-1.5 text-[#929bad] transition hover:bg-[#161b27] hover:text-white disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5 p-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
            >
              {error}
            </div>
          )}

          {/* Star Selector */}
          <div className="rounded-xl border border-[#252e3e] bg-[#080b12] p-4 text-center">
            <p className="text-xs text-[#929bad]">
              How was your journey with {targetName.split(' ')[0]}?
            </p>

            <div className="mt-3 flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= activeRating;
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(0)}
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                    className="cursor-pointer rounded-lg p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      size={28}
                      className={
                        filled
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-[#39455c]'
                      }
                    />
                  </button>
                );
              })}
            </div>

            <p className="mt-2 text-xs font-semibold text-amber-300">
              {RATING_LABELS[activeRating]} ({activeRating}/5)
            </p>
          </div>

          {/* Quick Tags */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-[#c7cddd]">
                Highlights (optional)
              </span>
              <span className="text-[11px] text-[#707B8F]">
                {selectedTags.length}/5 selected
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {availableTags.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      isSelected
                        ? 'border-[#8b78ff] bg-[#8b78ff]/20 text-[#d8d0ff]'
                        : 'border-[#252e3e] bg-[#080b12] text-[#929bad] hover:border-[#39455c] hover:text-white'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Comment */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="review-comment"
                className="text-xs font-medium text-[#c7cddd]"
              >
                Written feedback (optional)
              </label>
              <span className="text-[11px] text-[#707B8F]">
                {comment.length}/600
              </span>
            </div>

            <textarea
              id="review-comment"
              rows={3}
              maxLength={600}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={`Share your experience riding with ${targetName.split(' ')[0]}...`}
              className="w-full rounded-xl border border-[#252e3e] bg-[#080b12] p-3 text-xs text-white placeholder-[#657086] outline-none transition focus:border-[#8b78ff]"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[#252e3e] pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-[#252e3e] bg-[#080b12] px-4 py-2 text-xs font-medium text-[#c7cddd] transition hover:text-white disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-[#8b78ff] to-[#c084fc] px-5 py-2 text-xs font-bold text-white shadow-md transition hover:opacity-90 disabled:opacity-50"
            >
              {isSubmitting && (
                <LoaderCircle size={14} className="animate-spin" />
              )}
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
