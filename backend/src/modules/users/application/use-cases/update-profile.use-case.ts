import {
  Inject,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { USER_REPOSITORY } from '../../domain/repositories/user.repository';
import type { IUserRepository } from '../../domain/repositories/user.repository';
import type { UpdateProfileDto } from '../dto/update-profile.dto';
import { API_MESSAGES } from '../../../../common/constants/message.constants';
import { PROFILE_PHOTO_STORAGE } from '../ports/profile-photo-storage';
import type { IProfilePhotoStorage } from '../ports/profile-photo-storage';
import type { IUpdateProfileUseCase } from '../interfaces/update-profile.use-case.interface';

@Injectable()
export class UpdateProfileUseCase implements IUpdateProfileUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,

    @Inject(PROFILE_PHOTO_STORAGE)
    private readonly profilePhotoStorage: IProfilePhotoStorage,
  ) {}

  async execute(userId: string, dto: UpdateProfileDto) {
    const user = await this.userRepository.findById(userId);

    if (!user) {
      throw new NotFoundException(API_MESSAGES.USERS.NOT_FOUND);
    }

    let parsedDob: Date | undefined;

    if (dto.dateOfBirth) {
      parsedDob = new Date(dto.dateOfBirth);
      if (Number.isNaN(parsedDob.getTime())) {
        throw new BadRequestException('Invalid date of birth.');
      }

      const today = new Date();
      let age = today.getFullYear() - parsedDob.getFullYear();
      const monthDiff = today.getMonth() - parsedDob.getMonth();
      if (
        monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < parsedDob.getDate())
      ) {
        age--;
      }

      if (age < 18 || age > 100) {
        throw new BadRequestException(
          'You must be between 18 and 100 years old.',
        );
      }
    }

    const { dateOfBirth: _rawDob, ...restDto } = dto;

    const updatedUser = await this.userRepository.updateProfile(userId, {
      ...restDto,
      ...(parsedDob !== undefined && { dateOfBirth: parsedDob }),
    });

    if (!updatedUser) {
      throw new NotFoundException(API_MESSAGES.USERS.NOT_FOUND);
    }

    if (
      updatedUser.profilePhoto &&
      !updatedUser.profilePhoto.startsWith('http')
    ) {
      updatedUser.profilePhoto = await this.profilePhotoStorage.getUrl(
        updatedUser.profilePhoto,
      );
    }

    return updatedUser;
  }
}
