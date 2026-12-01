import type { IdentityVerificationInfo } from '../../../identity-verification/types/identity-verification.types';

export type AccountStatus = 'active' | 'suspended' | 'deactivated';
export type KycStatusFilter =
  'not_started' | 'pending' | 'verified' | 'rejected';

export interface AdminUserListItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  profilePhoto?: string;
  role: string;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  idVerified: boolean;
  identityVerification?: IdentityVerificationInfo;
  createdAt: string;
}

export interface AdminUserListResponse {
  users: AdminUserListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminUserListParams {
  page: number;
  limit: number;
  search?: string;
  accountStatus?: AccountStatus;
  kycStatus?: KycStatusFilter;
  emailVerified?: boolean;
}

export interface AdminUserLocation {
  city?: string;
  state?: string;
  country?: string;
}

export interface AdminUserDetails {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  about?: string;
  profilePhoto?: string;
  role: string;
  accountStatus: 'active' | 'suspended' | 'deactivated';
  emailVerified: boolean;
  phoneVerified: boolean;
  idVerified: boolean;
  identityVerification?: IdentityVerificationInfo;
  languages: string[];
  location?: AdminUserLocation | null;
  completedRideCount: number;
  rating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserDetailsResponse {
  user: AdminUserDetails;
}
