import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  ExternalLink,
  MessageSquareText,
  Star,
} from 'lucide-react';
import EmptyState from '../../../components/EmptyState';
import LoadingState from '../../../components/LoadingState';
import Pagination from '../../../components/layout/Pagination';
import UserAvatar from '../../../components/UserAvatar';
import { getMyProfile } from '../../user/api/profile.api';
import { getMyReviews } from '../api/review.api';
import type {
  MyReviewsTab,
  ReviewItem,
  ReviewPaginationMeta,
  ReviewUserSummary,
} from '../types/review.types';

const PAGE_SIZE = 10;

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatUserName(
  user: ReviewUserSummary | null,
  fallbackId: string,
): string {
  if (!user) return `Traveller #${fallbackId.slice(-6).toUpperCase()}`;
  const full = `${user.firstName} ${user.lastName}`.trim();
  return full || `Traveller #${fallbackId.slice(-6).toUpperCase()}`;
}

export default function MyReviewsPage() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<MyReviewsTab>('received');
  const [page, setPage] = useState(1);

  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [meta, setMeta] = useState<ReviewPaginationMeta>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [ratingSummary, setRatingSummary] = useState({
    rating: 0,
    reviewCount: 0,
  });

  const [loadedKey, setLoadedKey] = useState('');
  const [error, setError] = useState('');

  const queryKey = `${activeTab}|${page}`;
  const isLoading = loadedKey !== queryKey;

  useEffect(() => {
    let isActive = true;

    getMyProfile()
      .then((profile) => {
        if (!isActive) return;
        setRatingSummary({
          rating: profile.rating ?? 0,
          reviewCount: profile.reviewCount ?? 0,
        });
      })
      .catch(() => undefined);

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    getMyReviews({
      tab: activeTab,
      page,
      limit: PAGE_SIZE,
    })
      .then((result) => {
        if (!isActive) return;
        setReviews(result.reviews);
        setMeta(result.meta);
        setError('');
        setLoadedKey(queryKey);
      })
      .catch((err: unknown) => {
        if (!isActive) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load your reviews.',
        );
        setLoadedKey(queryKey);
      });

    return () => {
      isActive = false;
    };
  }, [activeTab, page, queryKey]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16 font-sans text-white">
      {/* Header & Rating Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 sm:p-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Ratings &amp; Reviews
          </h1>
          <p className="mt-1 text-xs text-[#929bad]">
            View verified feedback received from co-travellers and reviews you
            have submitted.
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-[#252e3e] bg-[#080b12] px-4 py-3">
          <div className="flex items-center gap-1.5 text-amber-400">
            <Star size={20} className="fill-amber-400" />
            <span className="text-2xl font-bold text-white">
              {ratingSummary.rating > 0 ? ratingSummary.rating.toFixed(1) : '—'}
            </span>
          </div>
          <div className="h-8 w-px bg-[#252e3e]" />
          <div>
            <p className="text-xs font-semibold text-white">
              {ratingSummary.reviewCount}{' '}
              {ratingSummary.reviewCount === 1 ? 'Review' : 'Reviews'}
            </p>
            <p className="text-[11px] text-[#929bad]">Overall rating</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#252e3e] bg-[#111722] p-3.5">
        <div className="flex gap-2">
          {(
            [
              { id: 'received', label: 'Reviews Received' },
              { id: 'given', label: 'Reviews Given' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setPage(1);
              }}
              className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'border-[#8b78ff] bg-[#8b78ff]/20 text-white'
                  : 'border-[#252e3e] bg-[#080b12] text-[#929bad] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {!isLoading && (
          <span className="text-xs text-[#929bad]">
            {meta.total} {meta.total === 1 ? 'entry' : 'entries'}
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-4 text-xs text-rose-300"
        >
          {error}
        </div>
      )}

      {/* Review List */}
      {isLoading ? (
        <LoadingState message="Loading reviews..." />
      ) : reviews.length === 0 ? (
        <EmptyState
          title={
            activeTab === 'received'
              ? 'No reviews received yet'
              : 'No reviews submitted yet'
          }
          description={
            activeTab === 'received'
              ? 'Completed journeys rated by drivers or passengers will appear here.'
              : 'After completing a ride, rate your driver or passenger from the completed trip or booking page.'
          }
          icon={<MessageSquareText size={24} />}
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((item) => {
            const counterparty =
              activeTab === 'received' ? item.reviewer : item.reviewee;
            const counterpartyId =
              activeTab === 'received' ? item.reviewerId : item.revieweeId;
            const counterpartyName = formatUserName(
              counterparty,
              counterpartyId,
            );
            const originShort = item.routeSnapshot.originName.split(',')[0];
            const destShort = item.routeSnapshot.destinationName.split(',')[0];
            const openAsDriver =
              activeTab === 'received'
                ? item.reviewerRole === 'passenger'
                : item.reviewerRole === 'driver';

            return (
              <article
                key={item.id}
                className="space-y-3.5 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      firstName={counterparty?.firstName ?? 'T'}
                      lastName={counterparty?.lastName ?? ''}
                      profilePhoto={counterparty?.profilePhoto}
                      size="small"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-bold text-white">
                          {activeTab === 'given'
                            ? `To ${counterpartyName}`
                            : counterpartyName}
                        </h2>
                        <span className="rounded-full border border-[#8b78ff]/30 bg-[#8b78ff]/10 px-2.5 py-0.5 text-[10px] font-medium capitalize text-[#c4b5fd]">
                          {activeTab === 'received'
                            ? `As ${item.reviewerRole}`
                            : `Rated as ${item.reviewerRole}`}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#929bad]">
                        <span>
                          {originShort} → {destShort}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={11} />
                          {formatDate(item.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 rounded-xl border border-amber-500/25 bg-amber-500/10 px-2.5 py-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={13}
                        className={
                          star <= item.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-[#39455c]'
                        }
                      />
                    ))}
                    <span className="ml-1 text-xs font-bold text-amber-300">
                      {item.rating}.0
                    </span>
                  </div>
                </div>

                {item.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[#252e3e] bg-[#080b12] px-2.5 py-1 text-[11px] text-[#c7cddd]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {item.comment && (
                  <p className="rounded-xl border border-[#252e3e] bg-[#080b12] p-3.5 text-xs leading-relaxed text-[#d7dce8]">
                    {item.comment}
                  </p>
                )}

                <div className="flex items-center justify-between border-t border-[#252e3e] pt-3 text-xs">
                  <span className="text-[11px] text-[#707B8F]">
                    Trip date: {formatDate(item.routeSnapshot.departureTime)}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/bookings/${item.bookingId}${openAsDriver ? '?role=driver' : ''}`,
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#8b78ff]/35 bg-[#8b78ff]/15 px-3 py-1.5 text-xs font-semibold text-[#c7bfff] transition hover:bg-[#8b78ff]/25"
                  >
                    <ExternalLink size={12} />
                    View Booking
                  </button>
                </div>
              </article>
            );
          })}

          {meta.totalPages > 1 && (
            <div className="flex justify-center pt-2">
              <Pagination
                currentPage={page}
                totalPages={meta.totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
