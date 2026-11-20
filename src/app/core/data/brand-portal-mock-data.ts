import { RegistrationActivityPoint } from '../models/admin';
import { BrandPortalStats, BrandRegistration, BrandSubmission } from '../models/brand-portal';
import { CampaignPlatform, PublicCampaign } from '../models/campaign';
import { RegistrationStatus } from '../models/registration';
import { CurrencyTotal, SubmissionStatus } from '../models/submission';

/**
 * Seed data for {@link MockBrandPortalRepository}: one brand, three campaigns,
 * and enough registrations and submissions to exercise every filter. Totals on
 * the dashboard are derived from these rows so the numbers always agree.
 */

const BRAND_ID = 'brand-mock-ewale';
const BRAND_NAME = 'E-WALE';
const ACTIVITY_DAYS = 21;
const DAY_MS = 24 * 60 * 60 * 1000;

function daysFromNow(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString();
}

function baseCampaign(overrides: Partial<PublicCampaign>): PublicCampaign {
  return {
    slug: '',
    title: '',
    demo: false,
    brandId: BRAND_ID,
    brand: { name: BRAND_NAME, logoUrl: null, logoBg: '#0B51F0', logoFit: 'contain' },
    status: 'ACTIVE',
    autoApproveRegistrations: false,
    registrationOpen: true,
    platforms: ['tiktok', 'instagram'],
    currency: '₵',
    cpm: 10,
    budgetSpent: 0,
    budgetTotal: 2000,
    description: 'Clip the E-WALE launch videos for your audience.',
    category: 'Finance',
    startDate: daysFromNow(-14),
    endDate: daysFromNow(14),
    avgReviewTime: '1d',
    tags: [],
    bannerUrl: null,
    requirementsNote: 'Tag @ewale and keep the logo visible for the first three seconds.',
    requirementsDocUrl: null,
    resourceLabel: null,
    resourceUrl: null,
    updatedAt: daysFromNow(-1),
    ...overrides,
  };
}

export function mockBrandCampaigns(): PublicCampaign[] {
  return [
    baseCampaign({
      slug: 'ewale-clipping',
      title: 'E-WALE Clipping',
      budgetSpent: 71.53,
      budgetTotal: 2000,
      registrationCount: 6,
      updatedAt: daysFromNow(-1),
    }),
    baseCampaign({
      slug: 'ewale-wallet-launch',
      title: 'E-WALE Wallet Launch',
      platforms: ['tiktok', 'x'],
      cpm: 8,
      budgetSpent: 420,
      budgetTotal: 1500,
      registrationCount: 3,
      startDate: daysFromNow(-40),
      endDate: daysFromNow(-5),
      status: 'CLOSED',
      registrationOpen: false,
      updatedAt: daysFromNow(-5),
    }),
    baseCampaign({
      slug: 'ewale-holiday-push',
      title: 'E-WALE Holiday Push',
      cpm: null,
      budgetSpent: null,
      budgetTotal: null,
      registrationCount: 0,
      startDate: daysFromNow(10),
      endDate: null,
      status: 'UPCOMING',
      registrationOpen: false,
      updatedAt: daysFromNow(-3),
    }),
  ];
}

const CREATORS = [
  'Ama Mensah',
  'Kojo Asante',
  'Efua Boateng',
  'Yaw Owusu',
  'Akosua Darko',
  'Kwame Nkansah',
  'Abena Ofori',
];

const REGISTRATION_SEED: [string, number, RegistrationStatus, CampaignPlatform, number][] = [
  // campaign slug, creator index, status, platform, days ago
  ['ewale-clipping', 0, 'ACCEPTED', 'tiktok', 1],
  ['ewale-clipping', 1, 'ACCEPTED', 'instagram', 2],
  ['ewale-clipping', 2, 'SUBMITTED', 'tiktok', 3],
  ['ewale-clipping', 3, 'UNDER_REVIEW', 'tiktok', 4],
  ['ewale-clipping', 4, 'REJECTED', 'instagram', 9],
  ['ewale-clipping', 5, 'ACCEPTED', 'tiktok', 12],
  ['ewale-wallet-launch', 0, 'ACCEPTED', 'tiktok', 30],
  ['ewale-wallet-launch', 6, 'ACCEPTED', 'x', 32],
  ['ewale-wallet-launch', 2, 'REJECTED', 'tiktok', 35],
];

function campaignRef(slug: string) {
  const campaign = mockBrandCampaigns().find((entry) => entry.slug === slug);
  return { slug, title: campaign?.title ?? slug, currency: campaign?.currency ?? '₵' };
}

function handle(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '_');
}

export function mockBrandRegistrations(): BrandRegistration[] {
  return REGISTRATION_SEED.map(([slug, creator, status, platform, daysAgo], index) => {
    const { title } = campaignRef(slug);
    return {
      id: `reg-${index + 1}`,
      status,
      platform,
      accountUrl: `https://www.${platform === 'x' ? 'x' : platform}.com/@${handle(CREATORS[creator])}`,
      createdAt: daysFromNow(-daysAgo),
      creator: { id: `creator-${creator + 1}`, fullName: CREATORS[creator] },
      campaign: { slug, title },
    };
  });
}

const SUBMISSION_SEED: [string, number, SubmissionStatus, number | null, number][] = [
  // campaign slug, creator index, status, verified views, days ago
  ['ewale-clipping', 0, 'APPROVED', 4200, 1],
  ['ewale-clipping', 1, 'SUBMITTED', null, 1],
  ['ewale-clipping', 5, 'UNDER_REVIEW', null, 2],
  ['ewale-clipping', 0, 'PAID', 2953, 6],
  ['ewale-wallet-launch', 0, 'PAID', 28000, 20],
  ['ewale-wallet-launch', 6, 'PAID', 24500, 22],
  ['ewale-wallet-launch', 6, 'REJECTED', null, 24],
];

export function mockBrandSubmissions(): BrandSubmission[] {
  return SUBMISSION_SEED.map(([slug, creator, status, views, daysAgo], index) => ({
    id: `sub-${index + 1}`,
    status,
    platform: 'tiktok',
    postUrl: `https://www.tiktok.com/@${handle(CREATORS[creator])}/video/73${index}1029384756`,
    verifiedViews: views,
    createdAt: daysFromNow(-daysAgo),
    creator: { id: `creator-${creator + 1}`, fullName: CREATORS[creator] },
    campaign: campaignRef(slug),
  }));
}

function activity(registrations: BrandRegistration[]): RegistrationActivityPoint[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Array.from({ length: ACTIVITY_DAYS }, (_, offset) => {
    const day = new Date(today.getTime() - (ACTIVITY_DAYS - 1 - offset) * DAY_MS);
    const next = day.getTime() + DAY_MS;
    return {
      date: day.toISOString().slice(0, 10),
      count: registrations.filter((row) => {
        const at = new Date(row.createdAt).getTime();
        return at >= day.getTime() && at < next;
      }).length,
    };
  });
}

function revenue(campaigns: PublicCampaign[]): CurrencyTotal[] {
  const totals = new Map<string, number>();
  for (const campaign of campaigns) {
    totals.set(
      campaign.currency,
      (totals.get(campaign.currency) ?? 0) + (campaign.budgetSpent ?? 0),
    );
  }
  return [...totals].map(([currency, amount]) => ({ currency, amount }));
}

export function mockBrandStats(): BrandPortalStats {
  const campaigns = mockBrandCampaigns();
  const registrations = mockBrandRegistrations();
  const weekAgo = Date.now() - 7 * DAY_MS;
  return {
    brandName: BRAND_NAME,
    totalRevenue: revenue(campaigns),
    publishedCampaigns: campaigns.filter((campaign) => campaign.status !== 'DRAFT').length,
    newRegistrations7d: registrations.filter((row) => new Date(row.createdAt).getTime() >= weekAgo)
      .length,
    totalRegistrations: registrations.length,
    totalCreators: new Set(registrations.map((row) => row.creator.id)).size,
    registrationActivity: activity(registrations),
  };
}
