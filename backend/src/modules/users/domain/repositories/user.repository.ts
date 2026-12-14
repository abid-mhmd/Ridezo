import type { UserEntity } from '../entities/user.entity';
import {
  AccountStatus,
  IdentityVerificationStatus,
  Gender,
} from '../enums/user.enums';

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export type CreateUserData = Pick<
  UserEntity,
  'firstName' | 'lastName' | 'email'
> &
  Partial<
    Omit<
      UserEntity,
      'id' | 'firstName' | 'lastName' | 'email' | 'createdAt' | 'updatedAt'
    >
  >;

export interface ListUsersQuery {
  page: number;
  limit: number;
  search?: string;
  accountStatus?: AccountStatus;
  kycStatus?: IdentityVerificationStatus;
  emailVerified?: boolean;
}

export interface IUserRepository {
  findById(id: string): Promise<UserEntity | null>;
  findByIds(ids: string[]): Promise<UserEntity[]>;
  findByEmail(email: string): Promise<UserEntity | null>;
  existsByEmail(email: string): Promise<boolean>;
  create(user: CreateUserData): Promise<UserEntity>;
  markEmailVerified(id: string): Promise<void>;
  findByEmailForAuthentication(email: string): Promise<UserEntity | null>;
  updatePasswordHash(userId: string, passwordHash: string): Promise<void>;
  findByGoogleId(googleId: string): Promise<UserEntity | null>;
  updateProfile(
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
      gender?: Gender;
      dateOfBirth?: Date;
      phone?: string;
    },
  ): Promise<UserEntity | null>;
  listUsers(
    query: ListUsersQuery,
  ): Promise<{ users: UserEntity[]; total: number }>;
  updateAccountStatus(
    userId: string,
    accountStatus: UserEntity['accountStatus'],
  ): Promise<UserEntity | null>;
  findByIdentityDocumentHash(documentHash: string): Promise<UserEntity | null>;
  updateIdentityVerification(
    userId: string,
    data: Partial<UserEntity['identityVerification']>,
  ): Promise<UserEntity | null>;
  updateRatingStats(
    userId: string,
    rating: number,
    reviewCount: number,
  ): Promise<void>;
}
