import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiResponseHelper } from '../../../common/helpers/api-response.helper';
import type { ApiResponse } from '../../../common/interfaces/api-responce.interface';
import {
  JwtAuthGuard,
  type AccessTokenPayload,
} from '../../auth/presentation/guards/jwt-auth.guard';
import { CreateReviewDto } from '../application/dto/create-review.dto';
import { ListMyReviewsQueryDto } from '../application/dto/list-my-reviews-query.dto';
import { ListUserReviewsQueryDto } from '../application/dto/list-user-reviews-query.dto';
import {
  CREATE_REVIEW_USE_CASE,
  type ICreateReviewUseCase,
} from '../application/interfaces/create-review.use-case.interface';
import {
  GET_BOOKING_REVIEWS_USE_CASE,
  type IGetBookingReviewsUseCase,
} from '../application/interfaces/get-booking-reviews.use-case.interface';
import {
  GET_USER_PUBLIC_REVIEWS_USE_CASE,
  type IGetUserPublicReviewsUseCase,
} from '../application/interfaces/get-user-public-reviews.use-case.interface';
import {
  LIST_MY_REVIEWS_USE_CASE,
  type IListMyReviewsUseCase,
} from '../application/interfaces/list-my-reviews.use-case.interface';
import {
  REVIEW_ENDPOINTS,
  REVIEW_MESSAGES,
} from './constants/review.constants';
import type {
  BookingReviewsResponseDto,
  ReviewResponseDto,
} from './dto/review-response.dto';
import { ReviewMapper } from './mappers/review.mapper';

type AuthenticatedRequest = Request & { user: AccessTokenPayload };

@Controller(REVIEW_ENDPOINTS.ROOT)
@UseGuards(JwtAuthGuard)
export class ReviewsController {
  constructor(
    @Inject(CREATE_REVIEW_USE_CASE)
    private readonly _createReviewUseCase: ICreateReviewUseCase,

    @Inject(LIST_MY_REVIEWS_USE_CASE)
    private readonly _listMyReviewsUseCase: IListMyReviewsUseCase,

    @Inject(GET_BOOKING_REVIEWS_USE_CASE)
    private readonly _getBookingReviewsUseCase: IGetBookingReviewsUseCase,

    @Inject(GET_USER_PUBLIC_REVIEWS_USE_CASE)
    private readonly _getUserPublicReviewsUseCase: IGetUserPublicReviewsUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createReview(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateReviewDto,
  ): Promise<ApiResponse<ReviewResponseDto>> {
    const item = await this._createReviewUseCase.execute(req.user.sub, dto);

    return ApiResponseHelper.success(
      ReviewMapper.toResponse(item),
      REVIEW_MESSAGES.CREATED,
    );
  }

  @Get(REVIEW_ENDPOINTS.ME)
  async listMyReviews(
    @Req() req: AuthenticatedRequest,
    @Query() query: ListMyReviewsQueryDto,
  ): Promise<ApiResponse<ReviewResponseDto[]>> {
    const result = await this._listMyReviewsUseCase.execute(
      req.user.sub,
      query,
    );

    return ApiResponseHelper.paginated(
      ReviewMapper.toResponseList(result.items),
      result.pagination,
      REVIEW_MESSAGES.LISTED,
    );
  }

  @Get(REVIEW_ENDPOINTS.BY_BOOKING)
  async getBookingReviews(
    @Req() req: AuthenticatedRequest,
    @Param('bookingId') bookingId: string,
  ): Promise<ApiResponse<BookingReviewsResponseDto>> {
    const result = await this._getBookingReviewsUseCase.execute(
      bookingId,
      req.user.sub,
    );

    return ApiResponseHelper.success(
      ReviewMapper.toBookingReviewsResponse(result),
      REVIEW_MESSAGES.BOOKING_REVIEWS_RETRIEVED,
    );
  }

  @Get(REVIEW_ENDPOINTS.BY_USER)
  async getUserPublicReviews(
    @Param('userId') userId: string,
    @Query() query: ListUserReviewsQueryDto,
  ): Promise<ApiResponse<ReviewResponseDto[]>> {
    const result = await this._getUserPublicReviewsUseCase.execute(
      userId,
      query,
    );

    return ApiResponseHelper.paginated(
      ReviewMapper.toResponseList(result.items),
      result.pagination,
      REVIEW_MESSAGES.LISTED,
    );
  }
}
