import { RegistrationActivityPoint } from './admin';
import { CampaignPlatform } from './campaign';
import { RegistrationStatus } from './registration';
import { CurrencyTotal, SubmissionStatus } from './submission';

/**
 * Brand-portal contracts (`/brand/*`). LIVE. Every call needs a Bearer session
 * whose user has role BRAND (401 without a session, 403 for other roles), and
 * the API scopes every response to that user's `brandId` server side. The
 * client never sends a brand ID as a filter. DRAFT campaigns never appear.
 *
 * Creator contact and payout details stay admin only: brand rows carry the
 * creator's display name and the public account they post from, nothing else.
 */

/** `GET /brand/stats` */
export interface BrandPortalStats {
  /** The brand's display name, for the dashboard header. */
  brandName: string;
  /**
   * Budget spent across the brand's campaigns, one entry per currency. Unlike
   * currencies are never added together.
   */
  totalRevenue: CurrencyTotal[];
  publishedCampaigns: number;
  newRegistrations7d: number;
  /** All-time registrations on the brand's campaigns. */
  totalRegistrations: number;
  /** Unique creators with at least one registration on the brand's campaigns. */
  totalCreators: number;
  /** Zero-filled, oldest first. */
  registrationActivity: RegistrationActivityPoint[];
}

export interface BrandPortalCampaignRef {
  slug: string;
  title: string;
}

/** One row of `GET /brand/registrations`. */
export interface BrandRegistration {
  id: string;
  status: RegistrationStatus;
  platform: CampaignPlatform;
  /** The public account the creator applied with. */
  accountUrl: string;
  createdAt: string;
  creator: { id: string; fullName: string };
  campaign: BrandPortalCampaignRef;
}

export interface BrandRegistrationQuery {
  campaignSlug?: string;
  status?: RegistrationStatus;
  /** Creator name, case-insensitive contains. */
  search?: string;
}

/** One row of `GET /brand/submissions`. */
export interface BrandSubmission {
  id: string;
  status: SubmissionStatus;
  platform: CampaignPlatform;
  /** https URL of the published clip. */
  postUrl: string;
  /** Set by ClapOut on approval; null before. */
  verifiedViews: number | null;
  createdAt: string;
  creator: { id: string; fullName: string };
  campaign: BrandPortalCampaignRef & { currency: string };
}

export interface BrandSubmissionQuery {
  campaignSlug?: string;
  status?: SubmissionStatus;
  /** Creator name or post URL, case-insensitive contains. */
  search?: string;
}
