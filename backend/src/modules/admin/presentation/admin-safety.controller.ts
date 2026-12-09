import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import { API_ENDPOINTS } from '../../../common/constants/api-endpoints.constants';
import { API_MESSAGES } from '../../../common/constants/message.constants';
import { ApiResponseHelper } from '../../../common/helpers/api-response.helper';
import type { ApiResponse } from '../../../common/interfaces/api-responce.interface';
import { JwtAuthGuard } from '../../auth/presentation/guards/jwt-auth.guard';
import { AdminSafetyIncidentQueryDto } from '../application/dto/admin-safety-incident-query.dto';
import { UpdateAdminSafetyIncidentDto } from '../application/dto/update-admin-safety-incident.dto';
import {
  GET_ADMIN_SAFETY_INCIDENT_DETAILS_USE_CASE,
  type IGetAdminSafetyIncidentDetailsUseCase,
} from '../application/interfaces/get-admin-safety-incident-details.use-case.interface';
import {
  LIST_ADMIN_SAFETY_INCIDENTS_USE_CASE,
  type IListAdminSafetyIncidentsUseCase,
} from '../application/interfaces/list-admin-safety-incidents.use-case.interface';
import {
  UPDATE_ADMIN_SAFETY_INCIDENT_USE_CASE,
  type IUpdateAdminSafetyIncidentUseCase,
} from '../application/interfaces/update-admin-safety-incident.use-case.interface';
import type {
  AdminSafetyIncidentResponseDto,
  PaginatedAdminSafetyIncidentsResponseDto,
} from './dto/admin-safety-incident-response.dto';
import { AdminRoleGuard } from './guards/admin-role.guard';
import { AdminSafetyIncidentMapper } from './mappers/admin-safety-incident.mapper';

interface AdminRequest extends Request {
  user: { sub: string; email?: string; role?: string };
}

@Controller(API_ENDPOINTS.ADMIN.SAFETY_INCIDENTS)
@UseGuards(JwtAuthGuard, AdminRoleGuard)
export class AdminSafetyController {
  constructor(
    @Inject(LIST_ADMIN_SAFETY_INCIDENTS_USE_CASE)
    private readonly _listIncidentsUseCase: IListAdminSafetyIncidentsUseCase,

    @Inject(GET_ADMIN_SAFETY_INCIDENT_DETAILS_USE_CASE)
    private readonly _getIncidentDetailsUseCase: IGetAdminSafetyIncidentDetailsUseCase,

    @Inject(UPDATE_ADMIN_SAFETY_INCIDENT_USE_CASE)
    private readonly _updateIncidentUseCase: IUpdateAdminSafetyIncidentUseCase,
  ) {}

  @Get()
  async listIncidents(
    @Query() query: AdminSafetyIncidentQueryDto,
  ): Promise<ApiResponse<PaginatedAdminSafetyIncidentsResponseDto>> {
    const result = await this._listIncidentsUseCase.execute(query);

    return ApiResponseHelper.success(
      {
        incidents: AdminSafetyIncidentMapper.toResponseList(result.items),
        counts: result.counts,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      API_MESSAGES.ADMIN.SAFETY_INCIDENTS_RETRIEVED_SUCCESS,
    );
  }

  @Get(API_ENDPOINTS.ADMIN.SAFETY_INCIDENT_BY_ID)
  async getIncidentDetails(
    @Param('incidentId') incidentId: string,
  ): Promise<ApiResponse<AdminSafetyIncidentResponseDto>> {
    const item = await this._getIncidentDetailsUseCase.execute(incidentId);

    return ApiResponseHelper.success(
      AdminSafetyIncidentMapper.toResponse(item),
      API_MESSAGES.ADMIN.SAFETY_INCIDENT_RETRIEVED_SUCCESS,
    );
  }

  @Patch(API_ENDPOINTS.ADMIN.SAFETY_INCIDENT_BY_ID)
  async updateIncident(
    @Req() req: AdminRequest,
    @Param('incidentId') incidentId: string,
    @Body() dto: UpdateAdminSafetyIncidentDto,
  ): Promise<ApiResponse<AdminSafetyIncidentResponseDto>> {
    const item = await this._updateIncidentUseCase.execute(
      req.user.sub,
      incidentId,
      dto,
    );

    return ApiResponseHelper.success(
      AdminSafetyIncidentMapper.toResponse(item),
      API_MESSAGES.ADMIN.SAFETY_INCIDENT_UPDATED_SUCCESS,
    );
  }
}
