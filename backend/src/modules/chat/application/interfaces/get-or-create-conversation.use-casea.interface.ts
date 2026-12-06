import type { ConversationEntity } from '../../domain/entities/conversation.entity';
import type { CreateConversationDto } from '../dto/create-conversation.dto';

export const GET_OR_CREATE_CONVERSATION_USE_CASE = Symbol(
  'GET_OR_CREATE_CONVERSATION_USE_CASE',
);

export interface IGetOrCreateConversationUseCase {
  execute(
    userId: string,
    dto: CreateConversationDto,
  ): Promise<ConversationEntity>;
}
