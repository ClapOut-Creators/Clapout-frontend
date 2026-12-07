import { PublicCampaign } from './campaign';

/** Brand contracts (`/admin/brands`). Every campaign belongs to exactly one brand. */

export type BrandStatus = 'ACTIVE' | 'INACTIVE';

export interface Brand {
  id: string;
  /** kebab of name, unique. */
  slug: string;
  name: string;
  /** https:// or a `data:image/` URL. */
  logoUrl: string | null;
  logoBg: string;
  logoFit: 'cover' | 'contain';
  website: string | null;
  industry: string | null;
  country: string | null;
  city: string | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  status: BrandStatus;
  /** Computed server side. */
  campaignCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BrandStats {
  totalCampaigns: number;
  totalRegistrations: number;
  revenue: number;
}

export interface BrandDetail extends Brand {
  stats: BrandStats;
  /** All statuses including DRAFT, newest first. */
  campaigns: PublicCampaign[];
}

/** Body for `POST /admin/brands`; `PATCH` takes the same fields partially. */
export interface BrandInput {
  name: string;
  logoUrl?: string | null;
  logoBg?: string;
  logoFit?: 'cover' | 'contain';
  website?: string | null;
  industry?: string | null;
  country?: string | null;
  city?: string | null;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  status?: BrandStatus;
}

/**
 * A brand portal login (`GET /admin/brands/:id/users`): a role BRAND account
 * that can read this brand's campaigns, registrations and submissions at
 * `/brand/*`. The rep never signs up; an admin grants the login (or a
 * completed brand invite does) and the rep picks a password from an emailed
 * link.
 */
export interface AdminBrandUser {
  id: string;
  email: string;
  fullName: string;
  /** When the rep first set a password. Null: the login was never activated. */
  activatedAt: string | null;
  createdAt: string;
}

/** Body for `POST /admin/brands/:id/users`. */
export interface CreateBrandUserInput {
  email: string;
  /** Defaults server side to the brand's contact name, then the brand name. */
  fullName?: string;
}

/**
 * What came back after a "choose a password" link was issued. The link is
 * valid even when the email failed; the admin can send it again.
 */
export interface BrandAccessLinkResult {
  user: AdminBrandUser;
  emailSent: boolean;
  linkExpiresAt: string;
  /** The mail provider's refusal, when `emailSent` is false. */
  emailError?: string;
}
