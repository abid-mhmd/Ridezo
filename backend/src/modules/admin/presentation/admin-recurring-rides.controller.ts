import {
  Body,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import { API_ENDPOINTS } from '../../../common/constants/api-endpoints.constants';
import { API_MESSAGES } from '../../../common/constants/message.constants';
import { ApiResponseHelper } from '../../../common/helpers/api-response.helper';
import { JwtAuthGuard } from '../../auth/presentation/guards/jwt-auth.guard';
import { ListRecurringRidesQueryDto } from '../../recurring-rides/application/dto/list-recurring-rides-query.dto';
import { UpdateRecurringStatusDto } from '../../recurring-rides/application/dto/update-recurring-status.dto';
import {
  GENERATE_UPCOMING_RIDES_USE_CASE,
  type IGenerateUpcomingRidesUseCase,
} from '../../recurring-rides/application/interfaces/generate-upcoming-rides.use-case.interface';
import {
  GET_RECURRING_RIDE_DETAILS_USE_CASE,
  type IGetRecurringRideDetailsUseCase,
} from '../../recurring-rides/application/interfaces/get-recurring-ride-details.use-case.interface';
import { RecurringRideStatus } from '../../recurring-rides/domain/enums/recurring-ride.enums';
import {
  RECURRING_RIDE_REPOSITORY,
  type IRecurringRideRepository,
} from '../../recurring-rides/domain/repositories/recurring-ride.repository';
import { RecurringRideMapper } from '../../recurring-rides/presentation/mappers/recurring-ride.mapper';
import {
  RIDE_REPOSITORY,
  type IRideRepository,
} from '../../rides/domain/repositories/ride.repository';
import { AdminRoleGuard } from './guards/admin-role.guard';

type AuthenticatedRequest = Request & { user: { sub: string } };

@Controller(API_ENDPOINTS.ADMIN.RECURRING_RIDES)
@UseGuards(JwtAuthGuard, AdminRoleGuard)
export class AdminRecurringRidesController {
  constructor(
    @Inject(RECURRING_RIDE_REPOSITORY)
    private readonly _recurringRideRepository: IRecurringRideRepository,
    @Inject(GET_RECURRING_RIDE_DETAILS_USE_CASE)
    private readonly _getRecurringRideDetailsUseCase: IGetRecurringRideDetailsUseCase,
    @Inject(GENERATE_UPCOMING_RIDES_USE_CASE)
    private readonly _generateUpcomingRidesUseCase: IGenerateUpcomingRidesUseCase,
    @Inject(RIDE_REPOSITORY)
    private readonly _rideRepository: IRideRepository,
  ) {}

  @Get()
  async listAll(@Query() query: ListRecurringRidesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const { schedules, total } = await this._recurringRideRepository.findAll({
      page,
      limit,
      status: query.status,
      search: query.search,
    });

    const items = RecurringRideMapper.toResponseList(schedules);

    return ApiResponseHelper.paginated(
      items,
      {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      API_MESSAGES.ADMIN.RECURRING_RIDES_RETRIEVED_SUCCESS,
    );
  }

  @Get(API_ENDPOINTS.ADMIN.RECURRING_RIDE_BY_ID)
  async getDetails(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    const result = await this._getRecurringRideDetailsUseCase.execute(
      id,
      req.user.sub,
      true,
    );

    return ApiResponseHelper.success(
      RecurringRideMapper.toDetailsResponse(result),
      API_MESSAGES.ADMIN.RECURRING_RIDE_RETRIEVED_SUCCESS,
    );
  }

  @Patch(API_ENDPOINTS.ADMIN.RECURRING_RIDE_STATUS)
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateRecurringStatusDto,
  ) {
    const updated = await this._recurringRideRepository.updateStatusByAdmin(
      id,
      dto.status,
    );

    if (!updated) {
      throw new NotFoundException('Recurring ride schedule not found.');
    }

    if (dto.status === RecurringRideStatus.CANCELLED && dto.cancelFutureRides) {
      await this._rideRepository.cancelFutureByRecurringRideId(updated.id);
    }

    return ApiResponseHelper.success(
      RecurringRideMapper.toResponse(updated),
      API_MESSAGES.ADMIN.RECURRING_RIDE_STATUS_UPDATED_SUCCESS,
    );
  }

  @Post(API_ENDPOINTS.ADMIN.RUN_RECURRING_GENERATION)
  async triggerGeneration() {
    const result = await this._generateUpcomingRidesUseCase.generateAllActive();

    return ApiResponseHelper.success(
      result,
      API_MESSAGES.ADMIN.RECURRING_GENERATION_TRIGGERED_SUCCESS,
    );
  }
}
