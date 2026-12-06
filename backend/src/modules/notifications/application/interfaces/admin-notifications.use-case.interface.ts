import type {
  AdminNotificationCounts,
  AdminNotificationsResult,
} from '../../domain/respositories/notification.repository';
import type { AdminListNotificationsQueryDto } from '../dto/admin-list-notification-query.dto';
import type { SendAnnouncementDto } from '../dto/send-anouncement.dto';

export const ADMIN_LIST_NOTIFICATIONS_USE_CASE = Symbol(
  'ADMIN_LIST_NOTIFICATIONS_USE_CASE',
);
export const SEND_ANNOUNCEMENT_USE_CASE = Symbol('SEND_ANNOUNCEMENT_USE_CASE');

export interface AdminListNotificationsOutput extends AdminNotificationsResult {
  page: number;
  limit: number;
  totalPages: number;
  counts: AdminNotificationCounts;
}

export interface IAdminListNotificationsUseCase {
  execute(
    query: AdminListNotificationsQueryDto,
  ): Promise<AdminListNotificationsOutput>;
}

export interface SendAnnouncementResult {
  targetedCount: number;
  sentCount: number;
}

export interface ISendAnnouncementUseCase {
  execute(
    adminId: string,
    dto: SendAnnouncementDto,
  ): Promise<SendAnnouncementResult>;
}
