export type AdminOverview = {
  users: number;
  listings: number;
  pendingListings: number;
  pendingVerifications: number;
  pendingRequests: number;
  walletVolumeNaira: number;
  trend: Array<{ date: string; users: number; listings: number }>;
  updatedAt: string;
};

export type AdminListingStatus = 'pending' | 'verified' | 'unverified' | 'rejected' | 'unknown';

export type AdminListingSummary = {
  id: string;
  title: string;
  type: string;
  city: string;
  area: string;
  ownerName: string;
  status: AdminListingStatus;
  createdAt: string;
};

export type AdminListingPage = {
  items: AdminListingSummary[];
  page: number;
  limit: number;
  total: number;
};
