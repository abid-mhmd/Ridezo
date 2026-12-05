import { Injectable } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import type { ConversationEntity } from '../../../domain/entities/conversation.entity';
import { ConversationStatus } from '../../../domain/enums/chat.enums';
import type {
  CreateConversationData,
  FindUserConversationsParams,
  IConversationRepository,
  PaginatedConversationsResult,
  UpdateLastMessageParams,
} from '../../../domain/repositories/conversation.repository';
import { Conversation, type ConversationDocument } from './conversation.schema';
import { InjectModel } from '@nestjs/mongoose';

Injectable();
export class MongooseConversationRepository implements IConversationRepository {
  constructor(
    @InjectModel(Conversation.name)
    private readonly _conversationModel: Model<ConversationDocument>,
  ) {}
  async findById(id: string): Promise<ConversationEntity | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    const doc = await this._conversationModel.findById(id).exec();
    return doc ? this._toEntity(doc) : null;
  }

  async findByRideAndParticipants(
    rideId: string,
    driverId: string,
    passengerId: string,
  ): Promise<ConversationEntity | null> {
    if (
      !Types.ObjectId.isValid(rideId) ||
      !Types.ObjectId.isValid(driverId) ||
      !Types.ObjectId.isValid(passengerId)
    ) {
      return null;
    }
    const doc = await this._conversationModel
      .findOne({
        rideId: new Types.ObjectId(rideId),
        driverId: new Types.ObjectId(driverId),
        passengerId: new Types.ObjectId(passengerId),
      })
      .exec();
    return doc ? this._toEntity(doc) : null;
  }
  async create(data: CreateConversationData): Promise<ConversationEntity> {
    const rideObjectId = new Types.ObjectId(data.rideId);
    const driverObjectId = new Types.ObjectId(data.driverId);
    const passengerObjectId = new Types.ObjectId(data.passengerId);

    const doc = await this._conversationModel.create({
      rideId: rideObjectId,
      driverId: driverObjectId,
      passengerId: passengerObjectId,
      participants: [driverObjectId, passengerObjectId],
      status: ConversationStatus.ACTIVE,
      lastMessageText: null,
      lastMessageAt: null,
      lastMessageSenderId: null,
      unreadCounts: {
        [data.driverId]: 0,
        [data.passengerId]: 0,
      },
    });

    return this._toEntity(doc);
  }
  async findByUser(
    params: FindUserConversationsParams,
  ): Promise<PaginatedConversationsResult> {
    const userObjectId = new Types.ObjectId(params.userId);
    const skip = (params.page - 1) * params.limit;

    const filter: Record<string, unknown> = {
      participants: userObjectId,
      status: ConversationStatus.ACTIVE,
    };

    if (params.unreadOnly) {
      filter[`unreadCounts.${params.userId}`] = { $gt: 0 };
    }

    const [docs, total] = await Promise.all([
      this._conversationModel
        .find(filter)
        .sort({ lastMessageAt: -1, updatedAt: -1 })
        .skip(skip)
        .limit(params.limit)
        .exec(),
      this._conversationModel.countDocuments(filter).exec(),
    ]);
    return {
      items: docs.map((doc) => this._toEntity(doc)),
      total,
    };
  }

  async updateLastMessage(
    params: UpdateLastMessageParams,
  ): Promise<ConversationEntity | null> {
    if (!Types.ObjectId.isValid(params.conversationId)) {
      return null;
    }
    const doc = await this._conversationModel
      .findByIdAndUpdate(
        params.conversationId,
        {
          $set: {
            lastMessageText: params.lastMessageText,
            lastMessageAt: params.lastMessageAt,
            lastMessageSenderId: new Types.ObjectId(params.senderId),
          },
          $inc: {
            [`unreadCounts.${params.recipientId}`]: 1,
          },
        },
        { new: true },
      )
      .exec();
    return doc ? this._toEntity(doc) : null;
  }

  async resetUnreadCount(
    conversationId: string,
    userId: string,
  ): Promise<ConversationEntity | null> {
    if (!Types.ObjectId.isValid(conversationId)) {
      return null;
    }

    const doc = await this._conversationModel
      .findByIdAndUpdate(
        conversationId,
        {
          $set: {
            [`unreadCounts.${userId}`]: 0,
          },
        },
        { new: true },
      )
      .exec();

    return doc ? this._toEntity(doc) : null;
  }
  async countTotalUnreadForUser(userId: string): Promise<number> {
    const docs = await this._conversationModel
      .find(
        {
          participants: new Types.ObjectId(userId),
          status: ConversationStatus.ACTIVE,
          [`unreadCounts.${userId}`]: { $gt: 0 },
        },
        { unreadCounts: 1 },
      )
      .exec();

    return docs.reduce((sum, doc) => {
      const counts = this._mapUnreadCounts(doc.unreadCounts);
      return sum + (counts[userId] ?? 0);
    }, 0);
  }
  async isParticipant(
    conversationId: string,
    userId: string,
  ): Promise<boolean> {
    if (
      !Types.ObjectId.isValid(conversationId) ||
      !Types.ObjectId.isValid(userId)
    ) {
      return false;
    }

    const exists = await this._conversationModel
      .exists({
        _id: new Types.ObjectId(conversationId),
        participants: new Types.ObjectId(userId),
      })
      .exec();

    return Boolean(exists);
  }

  private _mapUnreadCounts(
    rawCounts: Map<string, number> | Record<string, number> | undefined,
  ): Record<string, number> {
    if (!rawCounts) {
      return {};
    }

    if (rawCounts instanceof Map) {
      return Object.fromEntries(rawCounts.entries());
    }

    return { ...rawCounts };
  }
  private _toEntity(doc: ConversationDocument): ConversationEntity {
    return {
      id: doc._id.toString(),
      rideId: doc.rideId.toString(),
      driverId: doc.driverId.toString(),
      passengerId: doc.passengerId.toString(),
      participants: doc.participants.map((p) => p.toString()),
      status: doc.status,
      lastMessageText: doc.lastMessageText ?? null,
      lastMessageAt: doc.lastMessageAt ?? null,
      lastMessageSenderId: doc.lastMessageSenderId
        ? doc.lastMessageSenderId.toString()
        : null,
      unreadCounts: this._mapUnreadCounts(doc.unreadCounts),
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}
