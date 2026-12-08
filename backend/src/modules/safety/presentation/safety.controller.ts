import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import { API_MESSAGES } from '../../../common/constants/message.constants';
import { ApiResponseHelper } from '../../../common/helpers/api-response.helper';
import type { ApiResponse } from '../../../common/interfaces/api-responce.interface';
import {
  JwtAuthGuard,
  type AccessTokenPayload,
} from '../../auth/presentation/guards/jwt-auth.guard';
import { ConfirmSafetyDto } from '../application/dto/confirm-safety.dto';
import { CreateSafetyReportDto } from '../application/dto/create-safety-report.dto';
import { ListSafetyIncidentsQueryDto } from '../application/dto/list-safety-incidents-query.dto';
import { TriggerSosDto } from '../application/dto/trigger-sos.dto';
import {
  CONFIRM_SAFETY_USE_CASE,
  type ConfirmSafetyUseCase,
} from '../application/use-cases/confirm-safety.use-case';
import {
  CREATE_SAFETY_REPORT_USE_CASE,
  type CreateSafetyReportUseCase,
} from '../application/use-cases/create-safety-report.use-case';
import {
  GET_SAFETY_INCIDENT_DETAILS_USE_CASE,
  type GetSafetyIncidentDetailsUseCase,
} from '../application/use-cases/get-safety-incident-details.use-case';
import {
  LIST_MY_SAFETY_INCIDENTS_USE_CASE,
  type ListMySafetyIncidentsUseCase,
} from '../application/use-cases/list-my-safety-incidents.use-case';
import {
  TRIGGER_SOS_USE_CASE,
  type TriggerSosUseCase,
} from '../application/use-cases/trigger-sos.use-case';
import { SAFETY_ENDPOINTS } from './constants/safety-endpoints.constants';
import { SAFETY_MESSAGES } from './constants/safety-messages.constants';
import type {
  PaginatedSafetyIncidentsResponseDto,
  SafetyIncidentResponseDto,
} from './dto/safety-incident-response.dto';
import { SafetyIncidentMapper } from './mappers/safety-incident.mapper';

type AuthenticatedRequest = Request & { user?: AccessTokenPayload };

@Controller()
@UseGuards(JwtAuthGuard)
export class SafetyController {
  constructor(
    @Inject(TRIGGER_SOS_USE_CASE)
    private readonly _triggerSosUseCase: TriggerSosUseCase,

    @Inject(CONFIRM_SAFETY_USE_CASE)
    private readonly _confirmSafetyUseCase: ConfirmSafetyUseCase,

    @Inject(CREATE_SAFETY_REPORT_USE_CASE)
    private readonly _createSafetyReportUseCase: CreateSafetyReportUseCase,

    @Inject(LIST_MY_SAFETY_INCIDENTS_USE_CASE)
    private readonly _listMySafetyIncidentsUseCase: ListMySafetyIncidentsUseCase,

    @Inject(GET_SAFETY_INCIDENT_DETAILS_USE_CASE)
    private readonly _getSafetyIncidentDetailsUseCase: GetSafetyIncidentDetailsUseCase,
  ) {}

  @Post(SAFETY_ENDPOINTS.SOS)
  async triggerSos(
    @Req() request: AuthenticatedRequest,
    @Body() dto: TriggerSosDto,
  ): Promise<ApiResponse<SafetyIncidentResponseDto>> {
    const userId = this._requireUserId(request);
    const incident = await this._triggerSosUseCase.execute(userId, dto);

    return ApiResponseHelper.success(
      SafetyIncidentMapper.toResponse(incident),
      SAFETY_MESSAGES.SOS_TRIGGERED,
    );
  }

  @Post(SAFETY_ENDPOINTS.CONFIRM_SAFE)
  async confirmSafety(
    @Req() request: AuthenticatedRequest,
    @Body() dto: ConfirmSafetyDto,
  ): Promise<ApiResponse<SafetyIncidentResponseDto>> {
    const userId = this._requireUserId(request);
    const incident = await this._confirmSafetyUseCase.execute(userId, dto);

    return ApiResponseHelper.success(
      SafetyIncidentMapper.toResponse(incident),
      SAFETY_MESSAGES.SAFETY_CONFIRMED,
    );
  }

  @Post(SAFETY_ENDPOINTS.REPORTS)
  async createReport(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateSafetyReportDto,
  ): Promise<ApiResponse<SafetyIncidentResponseDto>> {
    const userId = this._requireUserId(request);
    const incident = await this._createSafetyReportUseCase.execute(userId, dto);

    return ApiResponseHelper.success(
      SafetyIncidentMapper.toResponse(incident),
      SAFETY_MESSAGES.REPORT_CREATED,
    );
  }

  @Get(SAFETY_ENDPOINTS.MY_INCIDENTS)
  async listMyIncidents(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListSafetyIncidentsQueryDto,
  ): Promise<ApiResponse<PaginatedSafetyIncidentsResponseDto>> {
    const userId = this._requireUserId(request);
    const result = await this._listMySafetyIncidentsUseCase.execute(
      userId,
      query,
    );

    return ApiResponseHelper.success(
      {
        incidents: SafetyIncidentMapper.toResponseList(result.items),
        counts: result.counts,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      SAFETY_MESSAGES.LIST_RETRIEVED,
    );
  }

  @Get(SAFETY_ENDPOINTS.BY_ID)
  async getIncidentDetails(
    @Req() request: AuthenticatedRequest,
    @Param('incidentId') incidentId: string,
  ): Promise<ApiResponse<SafetyIncidentResponseDto>> {
    const userId = this._requireUserId(request);
    const incident = await this._getSafetyIncidentDetailsUseCase.execute(
      userId,
      incidentId,
    );

    return ApiResponseHelper.success(
      SafetyIncidentMapper.toResponse(incident),
      SAFETY_MESSAGES.DETAILS_RETRIEVED,
    );
  }

  private _requireUserId(request: AuthenticatedRequest): string {
    if (!request.user?.sub) {
      throw new UnauthorizedException(
        API_MESSAGES.AUTH.AUTHENTICATION_REQUIRED,
      );
    }
    return request.user.sub;
  }
}
