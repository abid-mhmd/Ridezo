import { apiRequest } from '../../../api/http';
import { API_ENDPOINTS } from '../../../common/constants/api_endpoints';
import type { ApiResponse } from '../../../common/types/api-response.types';
import type {
  BookingReviewsData,
  CreateReviewPayload,
  MyReviewsTab,
  PaginatedReviewsResult,
  ReviewItem,
  ReviewPaginationMeta,
} from '../types/review.types';

type PaginatedReviewsApiResponse = ApiResponse<ReviewItem[]> & {
  meta?: ReviewPaginationMeta;
};

export async function createReview(
  payload: CreateReviewPayload,
): Promise<ReviewItem> {
  const response = await apiRequest<ApiResponse<ReviewItem>>(
    API_ENDPOINTS.REVIEWS.BASE,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );

  return response.data;
}

export async function getMyReviews(
  params: {
    tab?: MyReviewsTab;
    page?: number;
    limit?: number;
  } = {},
): Promise<PaginatedReviewsResult> {
  const tab = params.tab ?? 'received';
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;

  const query = new URLSearchParams({
    tab,
    page: String(page),
    limit: String(limit),
  });

  const response = await apiRequest<PaginatedReviewsApiResponse>(
    `${API_ENDPOINTS.REVIEWS.ME}?${query.toString()}`,
  );

  const reviews = Array.isArray(response.data) ? response.data : [];

  return {
    reviews,
    meta: response.meta ?? {
      page,
      limit,
      total: reviews.length,
      totalPages: 1,
    },
  };
}

export async function getBookingReviews(
  bookingId: string,
): Promise<BookingReviewsData> {
  const response = await apiRequest<ApiResponse<BookingReviewsData>>(
    API_ENDPOINTS.REVIEWS.BY_BOOKING(bookingId),
  );

  return response.data;
}

export async function getUserPublicReviews(
  userId: string,
  page = 1,
  limit = 10,
): Promise<PaginatedReviewsResult> {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  const response = await apiRequest<PaginatedReviewsApiResponse>(
    `${API_ENDPOINTS.REVIEWS.BY_USER(userId)}?${query.toString()}`,
  );

  const reviews = Array.isArray(response.data) ? response.data : [];

  return {
    reviews,
    meta: response.meta ?? {
      page,
      limit,
      total: reviews.length,
      totalPages: 1,
    },
  };
}
