import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { NotificationEntity } from '../../../domain/entities/notification.entity';
import {
  NotificationChannel,
  NotificationDeliveryStatus,
} from '../../../domain/enums/notificaiton.enums';
import {
  CreateNotificationData,
  FindUserNotificationsParams,
  INotificationRepository,
  PaginatedNotificationsResult,
  AdminFindNotificationsParams,
  AdminNotificationsResult,
} from '../../../domain/respositories/notification.repository';
import { Notification, type NotificationDocument } from './notification.schema';
import { Injectable } from '@nestjs/common';

interface CategoryCountAggregation {
  _id: string;
  count: number;
}

@Injectable()
export class MongooseNotificationRepository implements INotificationRepository {
  constructor(
    @InjectModel(Notification.name)
    private readonly _notificationModel: Model<NotificationDocument>,
  ) {}
  async create(data: CreateNotificationData): Promise<NotificationEntity> {
    const doc = await this._notificationModel.create({
      recipientId: new Types.ObjectId(data.recipientId),
      actorId: data.actorId ? new Types.ObjectId(data.actorId) : null,
      category: data.category,
      type: data.type,
      title: data.title,
      body: data.body,
      metadata: data.metadata ?? {},
      isRead: false,
      readAt: null,
      channel: data.channel ?? NotificationChannel.IN_APP,
      deliveryStatus:
        data.deliveryStatus ?? NotificationDeliveryStatus.DELIVERED,
      attempts: 1,
    });

    return this._toEntity(doc);
  }

  async findByRecipient(
    params: FindUserNotificationsParams,
  ): Promise<PaginatedNotificationsResult> {
    const recipientObjectId = new Types.ObjectId(params.recipientId);
    const skip = (params.page - 1) * params.limit;
    const filter: Record<string, unknown> = {
      recipientId: recipientObjectId,
    };

    if (params.category) {
      filter.category = params.category;
    }

    if (params.unreadOnly) {
      filter.isRead = false;
    }

    const [docs, total, unreadCount, categoryAggregation] = await Promise.all([
      this._notificationModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(params.limit)
        .exec(),
      this._notificationModel.countDocuments(filter).exec(),
      this._notificationModel
        .countDocuments({ recipientId: recipientObjectId, isRead: false })
        .exec(),
      this._notificationModel
        .aggregate<CategoryCountAggregation>([
          { $match: { recipientId: recipientObjectId } },
          { $group: { _id: '$category', count: { $sum: 1 } } },
        ])
        .exec(),
    ]);

    const categoryCounts: Record<string, number> = {};
    for (const entry of categoryAggregation) {
      categoryCounts[entry._id] = entry.count;
    }

    return {
      items: docs.map((doc) => this._toEntity(doc)),
      total,
      unreadCount,
      categoryCounts,
    };
  }

  async countUnreadByRecipient(recipientId: string): Promise<number> {
    return this._notificationModel
      .countDocuments({
        recipientId: new Types.ObjectId(recipientId),
        isRead: false,
      })
      .exec();
  }

  async markAsRead(
    id: string,
    recipientId: string,
    readAt: Date,
  ): Promise<NotificationEntity | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    const doc = await this._notificationModel
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(id),
          recipientId: new Types.ObjectId(recipientId),
        },
        { $set: { isRead: true, readAt } },
        { new: true },
      )
      .exec();
    return doc ? this._toEntity(doc) : null;
  }
  async findAll(
    params: AdminFindNotificationsParams,
  ): Promise<AdminNotificationsResult> {
    const skip = (params.page - 1) * params.limit;
    const filter: Record<string, unknown> = {};

    if (params.category) {
      filter.category = params.category;
    }

    if (params.deliveryStatus) {
      filter.deliveryStatus = params.deliveryStatus;
    }

    if (params.unreadOnly) {
      filter.isRead = false;
    }

    if (params.search?.trim()) {
      const trimmed = params.search.trim();
      const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const orConditions: Record<string, unknown>[] = [
        { title: regex },
        { body: regex },
      ];

      if (Types.ObjectId.isValid(trimmed)) {
        const oid = new Types.ObjectId(trimmed);
        orConditions.push({ _id: oid }, { recipientId: oid });
      }

      filter.$or = orConditions;
    }

    const [
      items,
      total,
      allTotal,
      pending,
      delivered,
      retrying,
      failed,
      unread,
    ] = await Promise.all([
      this._notificationModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(params.limit)
        .exec(),
      this._notificationModel.countDocuments(filter).exec(),
      this._notificationModel.countDocuments({}).exec(),
      this._notificationModel
        .countDocuments({
          deliveryStatus: NotificationDeliveryStatus.PENDING,
        })
        .exec(),
      this._notificationModel
        .countDocuments({
          deliveryStatus: NotificationDeliveryStatus.DELIVERED,
        })
        .exec(),
      this._notificationModel
        .countDocuments({
          deliveryStatus: NotificationDeliveryStatus.RETRYING,
        })
        .exec(),
      this._notificationModel
        .countDocuments({
          deliveryStatus: NotificationDeliveryStatus.FAILED,
        })
        .exec(),
      this._notificationModel.countDocuments({ isRead: false }).exec(),
    ]);

    return {
      items: items.map((doc) => this._toEntity(doc)),
      total,
      counts: {
        total: allTotal,
        pending,
        delivered,
        retrying,
        failed,
        unread,
      },
    };
  }

  async markAllAsRead(recipientId: string, readAt: Date): Promise<number> {
    const result = await this._notificationModel
      .updateMany(
        {
          recipientId: new Types.ObjectId(recipientId),
          isRead: false,
        },
        {
          $set: { isRead: true, readAt },
        },
      )
      .exec();

    return result.modifiedCount ?? 0;
  }
  private _toEntity(doc: NotificationDocument): NotificationEntity {
    return {
      id: doc._id.toString(),
      recipientId: doc.recipientId.toString(),
      actorId: doc.actorId ? doc.actorId.toString() : null,
      category: doc.category,
      type: doc.type,
      title: doc.title,
      body: doc.body,
      metadata: doc.metadata ?? {},
      isRead: Boolean(doc.isRead),
      readAt: doc.readAt ?? null,
      channel: doc.channel,
      deliveryStatus: doc.deliveryStatus,
      attempts: doc.attempts ?? 1,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}
