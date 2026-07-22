export const DONATION_STATUS = {
  AVAILABLE: 'available',
  CLAIM_REQUESTED: 'claim_requested',
  PICKUP_PENDING: 'pickup_pending',
  COMPLETED: 'completed',
  REJECTED: 'rejected',
  EXPIRED: 'expired',
};

const LEGACY_STATUS_MAP = {
  available: DONATION_STATUS.AVAILABLE,
  claimed: DONATION_STATUS.CLAIM_REQUESTED,
  'claim requested': DONATION_STATUS.CLAIM_REQUESTED,
  claim_requested: DONATION_STATUS.CLAIM_REQUESTED,
  approved: DONATION_STATUS.PICKUP_PENDING,
  'pickup pending': DONATION_STATUS.PICKUP_PENDING,
  pickup_pending: DONATION_STATUS.PICKUP_PENDING,
  completed: DONATION_STATUS.COMPLETED,
  rejected: DONATION_STATUS.REJECTED,
  expired: DONATION_STATUS.EXPIRED,
};

export const normalizeDonationStatus = (status) =>
  LEGACY_STATUS_MAP[String(status || '').trim().toLowerCase()] || DONATION_STATUS.AVAILABLE;

export const donationStatusLabel = (status) => {
  const normalized = normalizeDonationStatus(status);
  return normalized
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export const DONATION_STATUS_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Available', value: DONATION_STATUS.AVAILABLE },
  { label: 'Claim Requested', value: DONATION_STATUS.CLAIM_REQUESTED },
  { label: 'Pickup Pending', value: DONATION_STATUS.PICKUP_PENDING },
  { label: 'Completed', value: DONATION_STATUS.COMPLETED },
  { label: 'Rejected', value: DONATION_STATUS.REJECTED },
];
