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
import {
  PROFILE_PHOTO_STORAGE,
  type IProfilePhotoStorage,
} from '../../../users/application/ports/profile-photo-storage';
import type {
  ConversationEntity,
  ConversationUserSummary,
} from '../../domain/entities/conversation.entity';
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
    @Inject(PROFILE_PHOTO_STORAGE)
    private readonly _profilePhotoStorage: IProfilePhotoStorage,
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
      return this._resolveConversationPhotos(existing);
    }

    const created = await this._conversationRepository.create({
      rideId: dto.rideId,
      driverId,
      passengerId,
    });

    return this._resolveConversationPhotos(created);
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
