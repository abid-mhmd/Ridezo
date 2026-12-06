import { Inject, Injectable } from '@nestjs/common';

import {
  PROFILE_PHOTO_STORAGE,
  type IProfilePhotoStorage,
} from '../../../users/application/ports/profile-photo-storage';
import type {
  ConversationEntity,
  ConversationUserSummary,
} from '../../domain/entities/conversation.entity';
import { ConversationFilter } from '../../domain/enums/chat.enums';
import {
  CONVERSATION_REPOSITORY,
  type IConversationRepository,
} from '../../domain/repositories/conversation.repository';
import type { ListConversationsQueryDto } from '../dto/list-conversations-query.dto';
import type {
  IListConversationsUseCase,
  ListConversationsResult,
} from '../interfaces/list-conversations.use-case.interface';

@Injectable()
export class ListConversationsUseCase implements IListConversationsUseCase {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly _conversationRepository: IConversationRepository,
    @Inject(PROFILE_PHOTO_STORAGE)
    private readonly _profilePhotoStorage: IProfilePhotoStorage,
  ) {}

  async execute(
    userId: string,
    query: ListConversationsQueryDto,
  ): Promise<ListConversationsResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const unreadOnly = query.filter === ConversationFilter.UNREAD;

    const [result, totalUnread] = await Promise.all([
      this._conversationRepository.findByUser({
        userId,
        unreadOnly,
        page,
        limit,
      }),
      this._conversationRepository.countTotalUnreadForUser(userId),
    ]);

    const items = await Promise.all(
      result.items.map((conv) => this._resolveConversationPhotos(conv)),
    );

    return {
      items,
      page,
      limit,
      total: result.total,
      totalPages: Math.ceil(result.total / limit),
      totalUnread,
    };
  }

  private async _resolveUserPhoto(
    user?: ConversationUserSummary | null,
  ): Promise<ConversationUserSummary | null> {
    if (!user) return null;
    if (!user.profilePhoto || user.profilePhoto.startsWith('http')) {
      return user;
    }

    const url = await this._profilePhotoStorage.getUrl(user.profilePhoto);
    return { ...user, profilePhoto: url };
  }

  private async _resolveConversationPhotos(
    conversation: ConversationEntity,
  ): Promise<ConversationEntity> {
    const [driver, passenger] = await Promise.all([
      this._resolveUserPhoto(conversation.driver),
      this._resolveUserPhoto(conversation.passenger),
    ]);

    return { ...conversation, driver, passenger };
  }
}
