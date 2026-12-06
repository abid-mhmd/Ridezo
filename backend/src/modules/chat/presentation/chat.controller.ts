import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/presentation/guards/jwt-auth.guard';
import { CreateConversationDto } from '../application/dto/create-conversation.dto';
import { ListConversationsQueryDto } from '../application/dto/list-conversations-query.dto';
import { ListMessagesQueryDto } from '../application/dto/list-messages-query.dto';
import { SendMessageDto } from '../application/dto/send-message.dto';
import {
  GET_CONVERSATION_MESSAGES_USE_CASE,
  type IGetConversationMessagesUseCase,
} from '../application/interfaces/get-conversation-messages.use-case.interface';
import {
  GET_OR_CREATE_CONVERSATION_USE_CASE,
  type IGetOrCreateConversationUseCase,
} from '../application/interfaces/get-or-create-conversation.use-casea.interface';
import {
  LIST_CONVERSATIONS_USE_CASE,
  type IListConversationsUseCase,
} from '../application/interfaces/list-conversations.use-case.interface';
import {
  MARK_CONVERSATION_READ_USE_CASE,
  type IMarkConversationReadUseCase,
} from '../application/interfaces/mark-conversation-read.use-case.interface';
import {
  SEND_MESSAGE_USE_CASE,
  type ISendMessageUseCase,
} from '../application/interfaces/send-message.use-case.interface';
import { CHAT_ENDPOINTS } from './constants/chat-endpoints.constants';
import { CHAT_MESSAGES } from './constants/chat-messages.constants';
import { ChatMapper } from './mappers/chat.mapper';

interface AuthenticatedRequest {
  user: {
    sub: string;
    email: string;
    role: string;
  };
}

@Controller(CHAT_ENDPOINTS.BASE)
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(
    @Inject(GET_OR_CREATE_CONVERSATION_USE_CASE)
    private readonly _getOrCreateConversationUseCase: IGetOrCreateConversationUseCase,
    @Inject(LIST_CONVERSATIONS_USE_CASE)
    private readonly _listConversationsUseCase: IListConversationsUseCase,
    @Inject(GET_CONVERSATION_MESSAGES_USE_CASE)
    private readonly _getConversationMessagesUseCase: IGetConversationMessagesUseCase,
    @Inject(SEND_MESSAGE_USE_CASE)
    private readonly _sendMessageUseCase: ISendMessageUseCase,
    @Inject(MARK_CONVERSATION_READ_USE_CASE)
    private readonly _markConversationReadUseCase: IMarkConversationReadUseCase,
  ) {}

  @Post(CHAT_ENDPOINTS.CONVERSATIONS)
  async getOrCreateConversation(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateConversationDto,
  ) {
    const conversation = await this._getOrCreateConversationUseCase.execute(
      req.user.sub,
      dto,
    );

    return {
      success: true,
      message: CHAT_MESSAGES.CONVERSATION_READY,
      data: {
        conversation: ChatMapper.toConversationResponse(
          conversation,
          req.user.sub,
        ),
      },
    };
  }

  @Get(CHAT_ENDPOINTS.CONVERSATIONS)
  async listConversations(
    @Req() req: AuthenticatedRequest,
    @Query() query: ListConversationsQueryDto,
  ) {
    const result = await this._listConversationsUseCase.execute(
      req.user.sub,
      query,
    );

    return {
      success: true,
      message: CHAT_MESSAGES.CONVERSATIONS_FETCHED,
      data: {
        conversations: ChatMapper.toConversationResponseList(
          result.items,
          req.user.sub,
        ),
        totalUnread: result.totalUnread,
      },
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    };
  }

  @Get(CHAT_ENDPOINTS.CONVERSATION_MESSAGES)
  async getConversationMessages(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
    @Query() query: ListMessagesQueryDto,
  ) {
    const result = await this._getConversationMessagesUseCase.execute(
      req.user.sub,
      conversationId,
      query,
    );

    return {
      success: true,
      message: CHAT_MESSAGES.MESSAGES_FETCHED,
      data: {
        messages: ChatMapper.toMessageResponseList(result.items),
      },
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    };
  }

  @Post(CHAT_ENDPOINTS.CONVERSATION_MESSAGES)
  async sendMessage(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
    @Body() dto: SendMessageDto,
  ) {
    const message = await this._sendMessageUseCase.execute(
      req.user.sub,
      conversationId,
      dto,
    );

    return {
      success: true,
      message: CHAT_MESSAGES.MESSAGE_SENT,
      data: {
        message: ChatMapper.toMessageResponse(message),
      },
    };
  }

  @Patch(CHAT_ENDPOINTS.MARK_CONVERSATION_READ)
  async markConversationRead(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
  ) {
    const result = await this._markConversationReadUseCase.execute(
      req.user.sub,
      conversationId,
    );

    return {
      success: true,
      message: CHAT_MESSAGES.CONVERSATION_MARKED_READ,
      data: result,
    };
  }
}
