import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import {
  USER_REPOSITORY,
  type IUserRepository,
} from '../../../users/domain/repositories/user.repository';
import {
  IDENTITY_DOCUMENT_STORAGE,
  type IIdentityDocumentStorage,
} from '../../../users/application/ports/identity-document-storage';
import { IdentityVerificationStatus } from '../../../users/domain/enums/user.enums';
import type { UserEntity } from '../../../users/domain/entities/user.entity';
import { API_MESSAGES } from '../../../../common/constants/message.constants';
import type { ReviewUserIdentityDto } from '../dto/review-user-identity.dto';
import type { IReviewUserIdentityUseCase } from '../interfaces/review-user-identity.use-case.interface';
import {
  CREATE_NOTIFICATION_USE_CASE,
  type ICreateNotificationUseCase,
} from '../../../notifications/application/interfaces/create-notification.use-case.interface';
import {
  NotificationCategory,
  NotificationType,
} from '../../../notifications/domain/enums/notificaiton.enums';

@Injectable()
export class ReviewUserIdentityUseCase implements IReviewUserIdentityUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly _userRepository: IUserRepository,
    @Inject(IDENTITY_DOCUMENT_STORAGE)
    private readonly _identityDocumentStorage: IIdentityDocumentStorage,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
  ) {}

  async execute(
    userId: string,
    dto: ReviewUserIdentityDto,
  ): Promise<UserEntity> {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException(API_MESSAGES.ADMIN.INVALID_USER_ID);
    }

    const user = await this._userRepository.findById(userId);

    if (!user || user.role === 'admin') {
      throw new NotFoundException(API_MESSAGES.USERS.NOT_FOUND);
    }

    if (
      user.identityVerification?.status !== IdentityVerificationStatus.PENDING
    ) {
      throw new BadRequestException(
        'Only pending identity verification request can be reviewed',
      );
    }

    const isApproved = dto.decision === 'approve';
    const rejectionReason = dto.rejectionReason?.trim();

    if (!isApproved && !rejectionReason) {
      throw new BadRequestException('Please provide a rejection reason');
    }

    if (user.identityVerification.documentKey) {
      await this._identityDocumentStorage
        .delete(user.identityVerification.documentKey)
        .catch(() => undefined);
    }

    const now = new Date();
    const updatedUser = await this._userRepository.updateIdentityVerification(
      userId,
      {
        ...user.identityVerification,
        status: isApproved
          ? IdentityVerificationStatus.VERIFIED
          : IdentityVerificationStatus.REJECTED,
        documentKey: null,
        documentHash: isApproved
          ? user.identityVerification.documentHash
          : null,
        rejectionReason: isApproved ? null : rejectionReason!,
        verifiedAt: isApproved ? now : null,
        reviewedAt: now,
      },
    );

    if (!updatedUser) {
      throw new NotFoundException(API_MESSAGES.USERS.NOT_FOUND);
    }

    try {
      await this._createNotificationUseCase.execute({
        recipientId: updatedUser.id,
        category: NotificationCategory.ACCOUNT,
        type: isApproved
          ? NotificationType.IDENTITY_VERIFIED
          : NotificationType.IDENTITY_REJECTED,
        title: isApproved
          ? 'Identity Verification Approved'
          : 'Identity Verification Rejected',
        body: isApproved
          ? 'Your identity document has been verified. You can now host rides on Ridezo.'
          : `Your identity verification was rejected.${rejectionReason ? ` Reason: ${rejectionReason}` : ' Please review and resubmit your document.'}`,
        metadata: {
          actionUrl: '/profile',
        },
      });
    } catch {
      // Do not block admin review response
    }
    return updatedUser;
  }
}
