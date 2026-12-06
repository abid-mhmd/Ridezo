import {
  Body,
  Controller,
  Get,
  Inject,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import { ApiResponseHelper } from '../../../common/helpers/api-response.helper';
import { JwtAuthGuard } from '../../auth/presentation/guards/jwt-auth.guard';
import { AdminRoleGuard } from './guards/admin-role.guard';
import {
  ADMIN_LIST_NOTIFICATIONS_USE_CASE,
  SEND_ANNOUNCEMENT_USE_CASE,
  type IAdminListNotificationsUseCase,
  type ISendAnnouncementUseCase,
} from '../../notifications/application/interfaces/admin-notifications.use-case.interface';
import { AdminListNotificationsQueryDto } from '../../notifications/application/dto/admin-list-notification-query.dto';
import { SendAnnouncementDto } from '../../notifications/application/dto/send-anouncement.dto';
import { NotificationMapper } from '../../notifications/presentation/mappers/notification.mapper';

interface AdminRequest extends Request {
  user: { sub: string; email?: string; role?: string };
}

@Controller('admin/notifications')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
export class AdminNotificationsController {
  constructor(
    @Inject(ADMIN_LIST_NOTIFICATIONS_USE_CASE)
    private readonly _adminListNotificationsUseCase: IAdminListNotificationsUseCase,
    @Inject(SEND_ANNOUNCEMENT_USE_CASE)
    private readonly _sendAnnouncementUseCase: ISendAnnouncementUseCase,
  ) {}
  @Get()
  async listNotifications(@Query() query: AdminListNotificationsQueryDto) {
    const result = await this._adminListNotificationsUseCase.execute(query);

    return {
      success: true,
      message: 'Admin notifications retrieved successfully.',
      data: {
        notifications: result.items.map((item) =>
          NotificationMapper.toResponse(item),
        ),
        counts: result.counts,
      },
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    };
  }

  @Post('broadcast')
  async broadcastAnnouncement(
    @Req() req: AdminRequest,
    @Body() dto: SendAnnouncementDto,
  ) {
    const result = await this._sendAnnouncementUseCase.execute(
      req.user.sub,
      dto,
    );

    return ApiResponseHelper.success(
      result,
      'Announcement dispatched successfully.',
    );
  }
}
