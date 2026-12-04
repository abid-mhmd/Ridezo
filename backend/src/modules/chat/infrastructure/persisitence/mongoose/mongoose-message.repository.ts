import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { MessageEntity } from '../../../domain/entities/message.entity';
import { MessageType } from '../../../domain/enums/chat.enums';
import type {
  CreateMessageData,
  FindConversationMessagesParams,
  IMessageRepository,
  PaginatedMessagesResult,
} from '../../../domain/repositories/message.repository';
import { Message, type MessageDocument } from './message.schema';

@Injectable()
export class MongooseMessageRepository implements IMessageRepository {
  constructor(
    @InjectModel(Message.name)
    private readonly _messageModel: Model<MessageDocument>,
  ) {}

  async create(data: CreateMessageData): Promise<MessageEntity> {
    const doc = await this._messageModel.create({
      conversationId: new Types.ObjectId(data.conversationId),
      rideId: new Types.ObjectId(data.rideId),
      senderId: new Types.ObjectId(data.senderId),
      type: data.type ?? MessageType.TEXT,
      content: data.content,
      readBy: [
        {
          userId: new Types.ObjectId(data.senderId),
          readAt: new Date(),
        },
      ],
    });

    return this._toEntity(doc);
  }

  async findByConversation(
    params: FindConversationMessagesParams,
  ): Promise<PaginatedMessagesResult> {
    if (!Types.ObjectId.isValid(params.conversationId)) {
      return { items: [], total: 0 };
    }

    const conversationObjectId = new Types.ObjectId(params.conversationId);
    const skip = (params.page - 1) * params.limit;

    const [docs, total] = await Promise.all([
      this._messageModel
        .find({ conversationId: conversationObjectId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(params.limit)
        .exec(),
      this._messageModel
        .countDocuments({ conversationId: conversationObjectId })
        .exec(),
    ]);

    // Reverse so chat UI renders (oldest -> newest) like that.
    const chronological = docs.reverse().map((doc) => this._toEntity(doc));

    return {
      items: chronological,
      total,
    };
  }

  async markConversationMessagesAsRead(
    conversationId: string,
    readerId: string,
    readAt: Date,
  ): Promise<number> {
    if (
      !Types.ObjectId.isValid(conversationId) ||
      !Types.ObjectId.isValid(readerId)
    ) {
      return 0;
    }

    const readerObjectId = new Types.ObjectId(readerId);

    const result = await this._messageModel
      .updateMany(
        {
          conversationId: new Types.ObjectId(conversationId),
          senderId: { $ne: readerObjectId },
          'readBy.userId': { $ne: readerObjectId },
        },
        {
          $push: {
            readBy: {
              userId: readerObjectId,
              readAt,
            },
          },
        },
      )
      .exec();

    return result.modifiedCount ?? 0;
  }

  private _toEntity(doc: MessageDocument): MessageEntity {
    return {
      id: doc._id.toString(),
      conversationId: doc.conversationId.toString(),
      rideId: doc.rideId.toString(),
      senderId: doc.senderId.toString(),
      type: doc.type,
      content: doc.content,
      readBy: (doc.readBy ?? []).map((entry) => ({
        userId: entry.userId.toString(),
        readAt: entry.readAt,
      })),
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}
