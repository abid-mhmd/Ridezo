import {
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../../auth/presentation/guards/jwt-auth.guard';
import { ListNotificationsQueryDto } from '../application/dto/list-notification-query.dto';
import {
  GET_UNREAD_NOTIFICATION_COUNT_USE_CASE,
  type IGetUnreadNotificationCountUseCase,
} from '../application/interfaces/get-unread-notification-count.use-case.intreface';
import {
  LIST_NOTIFICATIONS_USE_CASE,
  type IListNotificationsUseCase,
} from '../application/interfaces/list-notification.use-case.interface';
import {
  MARK_ALL_NOTIFICATIONS_READ_USE_CASE,
  type IMarkAllNotificationsReadUseCase,
} from '../application/interfaces/mark-all-notification-read.use-case.interface';
import {
  MARK_NOTIFICATION_READ_USE_CASE,
  type IMarkNotificationReadUseCase,
} from '../application/interfaces/mark-notification-read.use-case.interface';
import { NOTIFICATION_ENDPOINTS } from './constants/notification-endpoints.constants';
import { NOTIFICATION_MESSAGES } from './constants/notification-message.constants';
import { NotificationMapper } from './mappers/notification.mapper';

interface AuthenticatedRequest {
  user: {
    sub: string;
    email: string;
    role: string;
  };
}

@Controller(NOTIFICATION_ENDPOINTS.BASE)
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(
    @Inject(LIST_NOTIFICATIONS_USE_CASE)
    private readonly _listNotificationsUseCase: IListNotificationsUseCase,
    @Inject(GET_UNREAD_NOTIFICATION_COUNT_USE_CASE)
    private readonly _getUnreadNotificationCountUseCase: IGetUnreadNotificationCountUseCase,
    @Inject(MARK_NOTIFICATION_READ_USE_CASE)
    private readonly _markNotificationReadUseCase: IMarkNotificationReadUseCase,
    @Inject(MARK_ALL_NOTIFICATIONS_READ_USE_CASE)
    private readonly _markAllNotificationsReadUseCase: IMarkAllNotificationsReadUseCase,
  ) {}

  @Get()
  async listNotifications(
    @Req() req: AuthenticatedRequest,
    @Query() query: ListNotificationsQueryDto,
  ) {
    const result = await this._listNotificationsUseCase.execute(
      req.user.sub,
      query,
    );
    return {
      success: true,
      message: NOTIFICATION_MESSAGES.LIST_FETCHED,
      data: {
        notifications: NotificationMapper.toResponseList(result.items),
        unreadCount: result.unreadCount,
        categoryCounts: result.categoryCounts,
      },
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    };
  }

  @Get(NOTIFICATION_ENDPOINTS.UNREAD_COUNT)
  async getUnreadCount(@Req() req: AuthenticatedRequest) {
    const unreadCount = await this._getUnreadNotificationCountUseCase.execute(
      req.user.sub,
    );
    return {
      success: true,
      message: NOTIFICATION_MESSAGES.UNREAD_COUNT_FETCHED,
      data: { unreadCount },
    };
  }

  @Patch(NOTIFICATION_ENDPOINTS.MARK_ALL_READ)
  async markAllAsRead(@Req() req: AuthenticatedRequest) {
    const result = await this._markAllNotificationsReadUseCase.execute(
      req.user.sub,
    );
    return {
      success: true,
      message: NOTIFICATION_MESSAGES.ALL_MARKED_AS_READ,
      data: result,
    };
  }

  @Patch(NOTIFICATION_ENDPOINTS.MARK_ALL_READ)
  async markAsRead(
    @Req() req: AuthenticatedRequest,
    @Param('notificationId') notificationId: string,
  ) {
    const result = await this._markNotificationReadUseCase.execute(
      req.user.sub,
      notificationId,
    );
    return {
      success: true,
      message: NOTIFICATION_MESSAGES.MARKED_AS_READ,
      data: {
        notification: NotificationMapper.toResponse(result.notification),
        unreadCount: result.unreadCount,
      },
    };
  }
}
