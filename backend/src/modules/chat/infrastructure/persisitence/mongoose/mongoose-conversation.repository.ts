import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type {
  ConversationEntity,
  ConversationRideSummary,
  ConversationUserSummary,
} from '../../../domain/entities/conversation.entity';
import { ConversationStatus } from '../../../domain/enums/chat.enums';
import type {
  CreateConversationData,
  FindUserConversationsParams,
  IConversationRepository,
  PaginatedConversationsResult,
  UpdateLastMessageParams,
} from '../../../domain/repositories/conversation.repository';
import { Conversation, type ConversationDocument } from './conversation.schema';

interface PopulatedUserDoc {
  _id: Types.ObjectId;
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  profilePhoto?: string | null;
}

interface PopulatedRideDoc {
  _id: Types.ObjectId;
  origin?: { name?: string };
  destination?: { name?: string };
  departureTime?: Date;
}

@Injectable()
export class MongooseConversationRepository implements IConversationRepository {
  private readonly _populatePaths = [
    { path: 'driverId', select: 'firstName lastName email phone profilePhoto' },
    {
      path: 'passengerId',
      select: 'firstName lastName email phone profilePhoto',
    },
    { path: 'rideId', select: 'origin.name destination.name departureTime' },
  ];

  constructor(
    @InjectModel(Conversation.name)
    private readonly _conversationModel: Model<ConversationDocument>,
  ) {}

  async findById(id: string): Promise<ConversationEntity | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }

    const doc = await this._conversationModel
      .findById(id)
      .populate(this._populatePaths)
      .exec();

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
      .populate(this._populatePaths)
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

    await doc.populate(this._populatePaths);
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
        .populate(this._populatePaths)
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
      .populate(this._populatePaths)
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
      .populate(this._populatePaths)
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

  private _extractId(value: unknown): string {
    if (value instanceof Types.ObjectId) {
      return value.toString();
    }
    if (typeof value === 'object' && value !== null && '_id' in value) {
      return String((value as { _id: Types.ObjectId })._id);
    }
    return String(value);
  }

  private _extractUserSummary(value: unknown): ConversationUserSummary | null {
    if (
      typeof value !== 'object' ||
      value === null ||
      value instanceof Types.ObjectId ||
      !('_id' in value)
    ) {
      return null;
    }

    const user = value as PopulatedUserDoc;
    return {
      id: user._id.toString(),
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      phone: user.phone ?? '',
      email: user.email ?? '',
      profilePhoto: user.profilePhoto ?? null,
    };
  }

  private _extractRideSummary(value: unknown): ConversationRideSummary | null {
    if (
      typeof value !== 'object' ||
      value === null ||
      value instanceof Types.ObjectId ||
      !('_id' in value)
    ) {
      return null;
    }

    const ride = value as PopulatedRideDoc;
    return {
      id: ride._id.toString(),
      originName: ride.origin?.name ?? '',
      destinationName: ride.destination?.name ?? '',
      departureTime: ride.departureTime ?? null,
    };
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
      rideId: this._extractId(doc.rideId),
      driverId: this._extractId(doc.driverId),
      passengerId: this._extractId(doc.passengerId),
      participants: doc.participants.map((p) => this._extractId(p)),
      status: doc.status,
      lastMessageText: doc.lastMessageText ?? null,
      lastMessageAt: doc.lastMessageAt ?? null,
      lastMessageSenderId: doc.lastMessageSenderId
        ? this._extractId(doc.lastMessageSenderId)
        : null,
      unreadCounts: this._mapUnreadCounts(doc.unreadCounts),
      driver: this._extractUserSummary(doc.driverId),
      passenger: this._extractUserSummary(doc.passengerId),
      ride: this._extractRideSummary(doc.rideId),
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}
