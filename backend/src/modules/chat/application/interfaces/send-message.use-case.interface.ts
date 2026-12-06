import type { MessageEntity } from '../../domain/entities/message.entity';
import type { SendMessageDto } from '../dto/send-message.dto';

export const SEND_MESSAGE_USE_CASE = Symbol('SEND_MESSAGE_USE_CASE');

export interface ISendMessageUseCase {
  execute(
    senderId: string,
    conversationId: string,
    dto: SendMessageDto,
  ): Promise<MessageEntity>;
}
