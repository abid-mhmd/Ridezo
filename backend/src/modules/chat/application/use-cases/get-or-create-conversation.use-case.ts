import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  RIDE_REPOSITORY,
  type IRideRepository,
} from '../../../rides/domain/repositories/ride.repository';
import type { ConversationEntity } from '../../domain/entities/conversation.entity';
import {
  CONVERSATION_REPOSITORY,
  type IConversationRepository,
} from '../../domain/repositories/conversation.repository';
import type { CreateConversationDto } from '../dto/create-conversation.dto';
import type { IGetOrCreateConversationUseCase } from '../interfaces/get-or-create-conversation.use-casea.interface';

@Injectable()
export class GetOrCreateConversationUseCase implements IGetOrCreateConversationUseCase {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly _conversationRepository: IConversationRepository,
    @Inject(RIDE_REPOSITORY)
    private readonly _rideRepository: IRideRepository,
  ) {}

  async execute(
    userId: string,
    dto: CreateConversationDto,
  ): Promise<ConversationEntity> {
    const ride = await this._rideRepository.findById(dto.rideId);
    if (!ride) {
      throw new NotFoundException('Ride not found.');
    }
    const driverId = ride.driverId.toString();
    const isDriver = driverId === userId;
    const passengerId = isDriver ? dto.participantId : userId;
    if (!passengerId) {
      throw new BadRequestException(
        'participantId is required when the driver starts a conversation.',
      );
    }
    if (driverId === passengerId) {
      throw new BadRequestException(
        'You cannot start a conversation with yourself.',
      );
    }
    const existing =
      await this._conversationRepository.findByRideAndParticipants(
        dto.rideId,
        driverId,
        passengerId,
      );

    if (existing) {
      return existing;
    }

    return this._conversationRepository.create({
      rideId: dto.rideId,
      driverId,
      passengerId,
    });
  }
}
