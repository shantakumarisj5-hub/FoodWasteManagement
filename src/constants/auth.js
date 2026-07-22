export const USER_ROLES = {
  RESTAURANT: 'restaurant',
  NGO: 'ngo',
};

export const VERIFICATION_STATUS = {
  PENDING: 'pending',
  VERIFIED: 'verified',
  REJECTED: 'rejected',
};

export const isVerifiedProfile = (profile) =>
  profile?.verificationStatus !== VERIFICATION_STATUS.REJECTED;
