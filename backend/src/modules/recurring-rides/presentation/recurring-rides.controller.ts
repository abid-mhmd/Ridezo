import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import { ApiResponseHelper } from '../../../common/helpers/api-response.helper';
import type { ApiResponse } from '../../../common/interfaces/api-responce.interface';
import { JwtAuthGuard } from '../../auth/presentation/guards/jwt-auth.guard';
import { CreateRecurringRideDto } from '../application/dto/create-recurring-ride.dto';
import { CreateRecurringSubscriptionDto } from '../application/dto/create-recurrring-subscription.dto';
import { ListRecurringRidesQueryDto } from '../application/dto/list-recurring-rides-query.dto';
import { RespondRecurringSubscriptionDto } from '../application/dto/respond-recurring-subscription.dto';
import { UpdateRecurringRideDto } from '../application/dto/update-recurring-ride.dto';
import { UpdateRecurringStatusDto } from '../application/dto/update-recurring-status.dto';
import {
  CANCEL_RECURRING_SUBSCRIPTION_USE_CASE,
  type ICancelRecurringSubscriptionUseCase,
} from '../application/interfaces/cancel-recurring-subscription.use-case';
import {
  CREATE_RECURRING_RIDE_USE_CASE,
  type ICreateRecurringRideUseCase,
} from '../application/interfaces/create-recurrng-ride.use-case.interface';
import {
  GET_RECURRING_RIDE_DETAILS_USE_CASE,
  type IGetRecurringRideDetailsUseCase,
} from '../application/interfaces/get-recurring-ride-details.use-case.interface';
import {
  LIST_MY_RECURRING_RIDES_USE_CASE,
  type IListMyRecurringRidesUseCase,
} from '../application/interfaces/list-recurring-rides.use-case.interface';
import {
  LIST_RECURRING_SUBSCRIPTIONS_USE_CASE,
  type IListRecurringSubscriptionsUseCase,
} from '../application/interfaces/list-recurring-subscription.use-case.interface';
import {
  REQUEST_RECURRING_SUBSCRIPTION_USE_CASE,
  type IRequestRecurringSubscriptionUseCase,
} from '../application/interfaces/request-recurring-subscription.use-case.interface';
import {
  RESPOND_RECURRING_SUBSCRIPTION_USE_CASE,
  type IRespondRecurringSubscriptionUseCase,
} from '../application/interfaces/respond-recurring-subscription.use-case.interface';
import {
  UPDATE_RECURRING_RIDE_USE_CASE,
  type IUpdateRecurringRideUseCase,
} from '../application/interfaces/update-recurring-ride.use-case.interface';
import {
  UPDATE_RECURRING_STATUS_USE_CASE,
  type IUpdateRecurringStatusUseCase,
} from '../application/interfaces/update-recurring-status.use-case.interface';
import type { RecurringSubscriptionStatus } from '../domain/enums/recurring-ride.enums';
import { RECURRING_RIDE_ENDPOINTS } from './constants/recurring-ride-endpoints.constants';
import { RECURRING_RIDE_MESSAGES } from './constants/recurring-ride-messages.constants';
import type {
  RecurringRideDetailsResponseDto,
  RecurringRideResponseDto,
  RecurringSubscriptionResponseDto,
} from './dto/recurring-ride-response.dto';
import { RecurringRideMapper } from './mappers/recurring-ride.mapper';

type AuthenticatedRequest = Request & { user: { sub: string } };

@Controller(RECURRING_RIDE_ENDPOINTS.ROOT)
@UseGuards(JwtAuthGuard)
export class RecurringRidesController {
  constructor(
    @Inject(CREATE_RECURRING_RIDE_USE_CASE)
    private readonly _createRecurringRideUseCase: ICreateRecurringRideUseCase,
    @Inject(LIST_MY_RECURRING_RIDES_USE_CASE)
    private readonly _listMyRecurringRidesUseCase: IListMyRecurringRidesUseCase,
    @Inject(GET_RECURRING_RIDE_DETAILS_USE_CASE)
    private readonly _getRecurringRideDetailsUseCase: IGetRecurringRideDetailsUseCase,
    @Inject(UPDATE_RECURRING_RIDE_USE_CASE)
    private readonly _updateRecurringRideUseCase: IUpdateRecurringRideUseCase,
    @Inject(UPDATE_RECURRING_STATUS_USE_CASE)
    private readonly _updateRecurringStatusUseCase: IUpdateRecurringStatusUseCase,
    @Inject(REQUEST_RECURRING_SUBSCRIPTION_USE_CASE)
    private readonly _requestSubscriptionUseCase: IRequestRecurringSubscriptionUseCase,
    @Inject(RESPOND_RECURRING_SUBSCRIPTION_USE_CASE)
    private readonly _respondSubscriptionUseCase: IRespondRecurringSubscriptionUseCase,
    @Inject(LIST_RECURRING_SUBSCRIPTIONS_USE_CASE)
    private readonly _listSubscriptionsUseCase: IListRecurringSubscriptionsUseCase,
    @Inject(CANCEL_RECURRING_SUBSCRIPTION_USE_CASE)
    private readonly _cancelSubscriptionUseCase: ICancelRecurringSubscriptionUseCase,
  ) {}
  @Post()
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateRecurringRideDto,
  ): Promise<
    ApiResponse<{ schedule: RecurringRideResponseDto; generatedCount: number }>
  > {
    const result = await this._createRecurringRideUseCase.execute(
      req.user.sub,
      dto,
    );

    return ApiResponseHelper.success(
      {
        schedule: RecurringRideMapper.toResponse(result.schedule),
        generatedCount: result.generatedCount,
      },
      RECURRING_RIDE_MESSAGES.CREATED,
    );
  }

  @Get(RECURRING_RIDE_ENDPOINTS.MY_TEMPLATES)
  async listMyTemplates(
    @Req() req: AuthenticatedRequest,
    @Query() query: ListRecurringRidesQueryDto,
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const { schedules, total } =
      await this._listMyRecurringRidesUseCase.execute(req.user.sub, query);

    return ApiResponseHelper.paginated(
      RecurringRideMapper.toResponseList(schedules),
      {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      RECURRING_RIDE_MESSAGES.LISTED,
    );
  }

  @Get(RECURRING_RIDE_ENDPOINTS.MY_SUBSCRIPTIONS)
  async listMySubscriptions(
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<RecurringSubscriptionResponseDto[]>> {
    const subscriptions =
      await this._listSubscriptionsUseCase.executeForPassenger(req.user.sub);

    return ApiResponseHelper.success(
      RecurringRideMapper.toSubscriptionResponseList(subscriptions),
      RECURRING_RIDE_MESSAGES.SUBSCRIPTIONS_LISTED,
    );
  }

  @Get(RECURRING_RIDE_ENDPOINTS.BY_ID)
  async getDetails(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<ApiResponse<RecurringRideDetailsResponseDto>> {
    const result = await this._getRecurringRideDetailsUseCase.execute(
      id,
      req.user.sub,
      false,
    );

    return ApiResponseHelper.success(
      RecurringRideMapper.toDetailsResponse(result),
      RECURRING_RIDE_MESSAGES.RETRIEVED,
    );
  }

  @Patch(RECURRING_RIDE_ENDPOINTS.BY_ID)
  async update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateRecurringRideDto,
  ): Promise<ApiResponse<RecurringRideResponseDto>> {
    const updated = await this._updateRecurringRideUseCase.execute(
      id,
      req.user.sub,
      dto,
    );

    return ApiResponseHelper.success(
      RecurringRideMapper.toResponse(updated),
      RECURRING_RIDE_MESSAGES.UPDATED,
    );
  }

  @Patch(RECURRING_RIDE_ENDPOINTS.STATUS)
  async updateStatus(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateRecurringStatusDto,
  ): Promise<ApiResponse<RecurringRideResponseDto>> {
    const updated = await this._updateRecurringStatusUseCase.execute(
      id,
      req.user.sub,
      dto,
    );

    return ApiResponseHelper.success(
      RecurringRideMapper.toResponse(updated),
      RECURRING_RIDE_MESSAGES.STATUS_UPDATED,
    );
  }

  @Post(RECURRING_RIDE_ENDPOINTS.SUBSCRIPTIONS)
  async requestSubscription(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: CreateRecurringSubscriptionDto,
  ): Promise<ApiResponse<RecurringSubscriptionResponseDto>> {
    const subscription = await this._requestSubscriptionUseCase.execute(
      id,
      req.user.sub,
      dto,
    );

    return ApiResponseHelper.success(
      RecurringRideMapper.toSubscriptionResponse(subscription),
      RECURRING_RIDE_MESSAGES.SUBSCRIPTION_REQUESTED,
    );
  }

  @Get(RECURRING_RIDE_ENDPOINTS.SUBSCRIPTIONS)
  async listScheduleSubscriptions(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Query('status') status?: RecurringSubscriptionStatus,
  ): Promise<ApiResponse<RecurringSubscriptionResponseDto[]>> {
    const subscriptions =
      await this._listSubscriptionsUseCase.executeForSchedule(
        id,
        req.user.sub,
        status,
      );

    return ApiResponseHelper.success(
      RecurringRideMapper.toSubscriptionResponseList(subscriptions),
      RECURRING_RIDE_MESSAGES.SUBSCRIPTIONS_LISTED,
    );
  }

  @Patch(RECURRING_RIDE_ENDPOINTS.RESPOND_SUBSCRIPTION)
  async respondToSubscription(
    @Req() req: AuthenticatedRequest,
    @Param('subId') subId: string,
    @Body() dto: RespondRecurringSubscriptionDto,
  ): Promise<ApiResponse<RecurringSubscriptionResponseDto>> {
    const updated = await this._respondSubscriptionUseCase.execute(
      subId,
      req.user.sub,
      dto,
    );

    return ApiResponseHelper.success(
      RecurringRideMapper.toSubscriptionResponse(updated),
      RECURRING_RIDE_MESSAGES.SUBSCRIPTION_RESPONDED,
    );
  }

  @Patch(RECURRING_RIDE_ENDPOINTS.CANCEL_SUBSCRIPTION)
  async cancelSubscription(
    @Req() req: AuthenticatedRequest,
    @Param('subId') subId: string,
  ): Promise<ApiResponse<RecurringSubscriptionResponseDto>> {
    const updated = await this._cancelSubscriptionUseCase.execute(
      subId,
      req.user.sub,
    );

    return ApiResponseHelper.success(
      RecurringRideMapper.toSubscriptionResponse(updated),
      RECURRING_RIDE_MESSAGES.SUBSCRIPTION_CANCELLED,
    );
  }
}
