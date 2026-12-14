import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  CreateUserData,
  ListUsersQuery,
  IUserRepository,
} from '../../../domain/repositories/user.repository';
import { IdentityVerificationStatus } from '../../../domain/enums/user.enums';
import type {
  IdentityVerification,
  UserEntity,
} from '../../../domain/entities/user.entity';
import { User, type UserDocument } from './user.schema';
import { UserRole } from '../../../domain/enums/user.enums';
import { BaseMongooseRepository } from '../../../../../infrastructure/persistence/mongoose/base-mongoose.repository';

@Injectable()
export class MongooseUserRepository
  extends BaseMongooseRepository<User>
  implements IUserRepository
{
  constructor(
    @InjectModel(User.name)
    model: Model<User>,
  ) {
    super(model);
  }

  async findById(id: string): Promise<UserEntity | null> {
    const user = await this.findDocumentById(id);

    return user ? this.toEntity(user) : null;
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.model
      .findOne({ email: normalizedEmail })
      .select('+passwordHash')
      .exec();

    return user ? this.toEntity(user) : null;
  }

  async existsByEmail(email: string): Promise<boolean> {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.model.exists({ email: normalizedEmail }).exec();

    return user !== null;
  }

  async create(userData: CreateUserData): Promise<UserEntity> {
    const user = await this.createDocument(userData);

    return this.toEntity(user);
  }

  async markEmailVerified(id: string): Promise<void> {
    await this.model
      .updateOne({ _id: id }, { $set: { emailVerified: true } })
      .exec();
  }

  async findByEmailForAuthentication(
    email: string,
  ): Promise<UserEntity | null> {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.model
      .findOne({ email: normalizedEmail })
      .select(`+passwordHash`)
      .exec();

    return user ? this.toEntity(user) : null;
  }

  async updatePasswordHash(
    userId: string,
    passwordHash: string,
  ): Promise<void> {
    const result = await this.model
      .updateOne({ _id: userId }, { $set: { passwordHash } })
      .exec();

    if (result.matchedCount === 0) {
      throw new Error('User not found.');
    }
  }

  async findByGoogleId(googleId: string): Promise<UserEntity | null> {
    const user = await this.model.findOne({ googleId }).exec();

    return user ? this.toEntity(user) : null;
  }

  async updateProfile(
    id: string,
    data: {
      firstName?: string;
      lastName?: string;
      about?: string;
      profilePhoto?: string;
      languages?: string[];
      preferences?: Record<string, unknown>;
      location?: {
        city?: string;
        state?: string;
      };
    },
  ): Promise<UserEntity | null> {
    const user = await this.model
      .findByIdAndUpdate(
        id,
        { $set: data },
        {
          new: true,
          runValidators: true,
        },
      )
      .select('-passwordHash')
      .exec();

    return user ? this.toEntity(user) : null;
  }

  async listUsers(
    query: ListUsersQuery,
  ): Promise<{ users: UserEntity[]; total: number }> {
    const { page, limit, search, accountStatus, kycStatus, emailVerified } =
      query;

    const filter: Record<string, unknown> = { role: { $ne: 'admin' } };
    const andConditions: Record<string, unknown>[] = [];

    if (accountStatus) {
      filter.accountStatus = accountStatus;
    }

    if (emailVerified !== undefined) {
      filter.emailVerified = emailVerified;
    }

    if (kycStatus === IdentityVerificationStatus.NOT_STARTED) {
      andConditions.push({
        $or: [
          {
            'identityVerification.status':
              IdentityVerificationStatus.NOT_STARTED,
          },
          { 'identityVerification.status': { $exists: false } },
          { 'identityVerification.status': null },
        ],
      });
    } else if (kycStatus) {
      filter['identityVerification.status'] = kycStatus;
    }

    if (search?.trim()) {
      const escapedSearch = search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      const searchRegex = new RegExp(escapedSearch, 'i');

      filter.$or = [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
      ];
    }

    const skip = (page - 1) * limit;
    const [documents, total] = await Promise.all([
      this.model
        .find(filter)
        .select('-passwordHash -googleId')
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),

      this.model.countDocuments(filter).exec(),
    ]);

    return {
      users: documents.map((user) => this.toEntity(user)),
      total,
    };
  }
  async updateAccountStatus(
    userId: string,
    accountStatus: UserEntity['accountStatus'],
  ): Promise<UserEntity | null> {
    const user = await this.model
      .findByIdAndUpdate(
        userId,
        { $set: { accountStatus } },
        {
          new: true,
          runValidators: true,
        },
      )
      .exec();

    return user ? this.toEntity(user) : null;
  }

  async findByIds(ids: string[]): Promise<UserEntity[]> {
    if (ids.length === 0) {
      return [];
    }

    const users = await this.model
      .find({
        _id: { $in: ids },
        role: { $ne: UserRole.ADMIN },
      })
      .select('-passwordHash -googleId')
      .exec();

    return users.map((user) => this.toEntity(user));
  }

  async findByIdentityDocumentHash(
    documentHash: string,
  ): Promise<UserEntity | null> {
    const doc = await this.model
      .findOne({ 'identityVerification.documentHash': documentHash })
      .exec();
    return doc ? this.toEntity(doc) : null;
  }

  async updateIdentityVerification(
    userId: string,
    data: IdentityVerification,
  ): Promise<UserEntity | null> {
    const doc = await this.model
      .findByIdAndUpdate(
        userId,
        { $set: { identityVerification: data } },
        { new: true },
      )
      .exec();

    return doc ? this.toEntity(doc) : null;
  }

  async updateRatingStats(
    userId: string,
    rating: number,
    reviewCount: number,
  ): Promise<void> {
    await this.model
      .updateOne(
        { _id: userId },
        {
          $set: {
            rating,
            reviewCount,
          },
        },
      )
      .exec();
  }

  private toEntity(user: UserDocument): UserEntity {
    const kyc = user.identityVerification;

    return {
      id: user._id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      passwordHash: user.passwordHash,
      about: user.about,
      profilePhoto: user.profilePhoto,

      role: user.role,
      accountStatus: user.accountStatus,

      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,

      identityVerification: {
        status: kyc?.status ?? IdentityVerificationStatus.NOT_STARTED,
        documentType: kyc?.documentType ?? null,
        maskedDocumentNumber: kyc?.maskedDocumentNumber ?? null,
        documentHash: kyc?.documentHash ?? null,
        documentKey: kyc?.documentKey ?? null,
        expiryDate: kyc?.expiryDate ?? null,
        rejectionReason: kyc?.rejectionReason ?? null,
        consentGivenAt: kyc?.consentGivenAt ?? null,
        submittedAt: kyc?.submittedAt ?? null,
        verifiedAt: kyc?.verifiedAt ?? null,
        reviewedAt: kyc?.reviewedAt ?? null,
      },

      location: user.location
        ? {
            city: user.location.city,
            state: user.location.state,
            country: user.location.country,
          }
        : undefined,
      preferences: user.preferences,
      languages: user.languages,

      completedRideCount: user.completedRideCount,
      rating: user.rating,
      reviewCount: user.reviewCount,
      googleId: user.googleId,
      gender: user.gender ?? undefined,
      dateOfBirth: user.dateOfBirth ?? undefined,

      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
