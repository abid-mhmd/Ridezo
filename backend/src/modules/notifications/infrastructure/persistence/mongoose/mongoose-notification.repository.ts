import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { NotificationEntity } from '../../../domain/entity/notification.entity';
import {
  NotificationChannel,
  NotificationDeliveryStatus,
} from '../../../domain/enums/notificaiton.enums';
import {
  CreateNotificationData,
  FindUserNotificationsParams,
  INotificationRepository,
  PaginatedNotificationsResult,
} from '../../../domain/respositories/notification.repository';
import { Notification, type NotificationDocument } from './notification.schema';
import { Injectable } from '@nestjs/common';
import { exec } from 'child_process';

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
