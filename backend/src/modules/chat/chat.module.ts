import { Inject, Module, type OnModuleInit } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RealtimeGateway } from '../../infrastructure/realtime/realtime.gateway';
import { SecurityModule } from '../../infrastructure/redis/security/security.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RidesModule } from '../rides/rides.module';
import { UsersModule } from '../users/users.module';
import { GET_CONVERSATION_MESSAGES_USE_CASE } from './application/interfaces/get-conversation-messages.use-case.interface';
import { GET_OR_CREATE_CONVERSATION_USE_CASE } from './application/interfaces/get-or-create-conversation.use-casea.interface';
import { LIST_CONVERSATIONS_USE_CASE } from './application/interfaces/list-conversations.use-case.interface';
import { MARK_CONVERSATION_READ_USE_CASE } from './application/interfaces/mark-conversation-read.use-case.interface';
import { SEND_MESSAGE_USE_CASE } from './application/interfaces/send-message.use-case.interface';
import { GetConversationMessagesUseCase } from './application/use-cases/get-conversation-messages.use-case';
import { GetOrCreateConversationUseCase } from './application/use-cases/get-or-create-conversation.use-case';
import { ListConversationsUseCase } from './application/use-cases/list-conversations.use-case';
import { MarkConversationReadUseCase } from './application/use-cases/mark-conversation-read.use-case';
import { SendMessageUseCase } from './application/use-cases/send-message.use-case';
import {
  CONVERSATION_REPOSITORY,
  type IConversationRepository,
} from './domain/repositories/conversation.repository';
import { MESSAGE_REPOSITORY } from './domain/repositories/message.repository';
import {
  Conversation,
  ConversationSchema,
} from './infrastructure/persisitence/mongoose/conversation.schema';
import {
  Message,
  MessageSchema,
} from './infrastructure/persisitence/mongoose/message.schema';
import { MongooseConversationRepository } from './infrastructure/persisitence/mongoose/mongoose-conversation.repository';
import { MongooseMessageRepository } from './infrastructure/persisitence/mongoose/mongoose-message.repository';
import { ChatController } from './presentation/chat.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Conversation.name, schema: ConversationSchema },
      { name: Message.name, schema: MessageSchema },
    ]),
    SecurityModule,
    UsersModule,
    RidesModule,
    NotificationsModule,
  ],
  controllers: [ChatController],
  providers: [
    {
      provide: CONVERSATION_REPOSITORY,
      useClass: MongooseConversationRepository,
    },
    {
      provide: MESSAGE_REPOSITORY,
      useClass: MongooseMessageRepository,
    },
    {
      provide: GET_OR_CREATE_CONVERSATION_USE_CASE,
      useClass: GetOrCreateConversationUseCase,
    },
    {
      provide: LIST_CONVERSATIONS_USE_CASE,
      useClass: ListConversationsUseCase,
    },
    {
      provide: GET_CONVERSATION_MESSAGES_USE_CASE,
      useClass: GetConversationMessagesUseCase,
    },
    {
      provide: SEND_MESSAGE_USE_CASE,
      useClass: SendMessageUseCase,
    },
    {
      provide: MARK_CONVERSATION_READ_USE_CASE,
      useClass: MarkConversationReadUseCase,
    },
  ],
  exports: [CONVERSATION_REPOSITORY],
})
export class ChatModule implements OnModuleInit {
  constructor(
    private readonly _realtimeGateway: RealtimeGateway,
    @Inject(CONVERSATION_REPOSITORY)
    private readonly _conversationRepository: IConversationRepository,
  ) {}

  onModuleInit(): void {
    this._realtimeGateway.registerRoomAuthorizer(
      'conversation',
      (userId, conversationId) =>
        this._conversationRepository.isParticipant(conversationId, userId),
    );
  }
}
