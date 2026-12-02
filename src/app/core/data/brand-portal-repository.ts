import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiError, toApiError } from '../api/api-error';
import { APP_ENVIRONMENT } from '../config/app-environment';
import { repositoryMode } from '../config/repository-mode';
import {
  BrandPortalStats,
  BrandRegistration,
  BrandRegistrationQuery,
  BrandSubmission,
  BrandSubmissionQuery,
} from '../models/brand-portal';
import { PublicCampaign } from '../models/campaign';
import {
  mockBrandCampaigns,
  mockBrandRegistrations,
  mockBrandStats,
  mockBrandSubmissions,
} from './brand-portal-mock-data';

/**
 * Read-only access to the signed-in brand's own data. There are deliberately
 * no write methods: brands cannot publish, edit, or change review decisions.
 *
 * API status: MOCKED. The backend has no BRAND role or `/brand/*` endpoints
 * yet, so `useMockAdapters` selects {@link MockBrandPortalRepository}. The HTTP
 * adapter targets the proposed contract recorded in HANDOFF.md.
 */
@Injectable({
  providedIn: 'root',
  useFactory: () =>
    repositoryMode() === 'mock' ? new MockBrandPortalRepository() : new HttpBrandPortalRepository(),
})
export abstract class BrandPortalRepository {
  /** `GET /brand/stats` */
  abstract stats(): Promise<BrandPortalStats>;
  /** `GET /brand/campaigns`, every status of the brand's own campaigns. */
  abstract campaigns(): Promise<PublicCampaign[]>;
  /** `GET /brand/campaigns/:slug`; 404 when it is missing or another brand's. */
  abstract campaign(slug: string): Promise<PublicCampaign>;
  /** `GET /brand/registrations`, newest first. */
  abstract registrations(query?: BrandRegistrationQuery): Promise<BrandRegistration[]>;
  /** `GET /brand/submissions`, newest first. */
  abstract submissions(query?: BrandSubmissionQuery): Promise<BrandSubmission[]>;
}

function toParams(query: object): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === 'string' && value !== '') {
      params = params.set(key, value);
    }
  }
  return params;
}

// Its own decorator, so DI builds this class and not the base class's factory.
@Injectable()
export class HttpBrandPortalRepository extends BrandPortalRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(APP_ENVIRONMENT).apiBaseUrl}/brand`;

  async stats(): Promise<BrandPortalStats> {
    return this.get<BrandPortalStats>('/stats');
  }

  async campaigns(): Promise<PublicCampaign[]> {
    return (await this.get<PublicCampaign[]>('/campaigns')) ?? [];
  }

  async campaign(slug: string): Promise<PublicCampaign> {
    return this.get<PublicCampaign>(`/campaigns/${encodeURIComponent(slug)}`);
  }

  async registrations(query: BrandRegistrationQuery = {}): Promise<BrandRegistration[]> {
    return (await this.get<BrandRegistration[]>('/registrations', toParams(query))) ?? [];
  }

  async submissions(query: BrandSubmissionQuery = {}): Promise<BrandSubmission[]> {
    return (await this.get<BrandSubmission[]>('/submissions', toParams(query))) ?? [];
  }

  private async get<T>(path: string, params?: HttpParams): Promise<T> {
    try {
      const response = await firstValueFrom(
        this.http.get<{ data: T }>(`${this.baseUrl}${path}`, { params }),
      );
      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  }
}

/** Long enough for the skeletons to show, short enough not to annoy. */
const MOCK_LATENCY_MS = 250;

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) =>
    setTimeout(() => resolve(structuredClone(value)), MOCK_LATENCY_MS),
  );
}

function contains(haystack: string, needle: string | undefined): boolean {
  return !needle || haystack.toLowerCase().includes(needle.trim().toLowerCase());
}

/** Seeded data for one brand, filtered the way the proposed API would. */
// Its own decorator, so DI builds this class and not the base class's factory.
@Injectable()
export class MockBrandPortalRepository extends BrandPortalRepository {
  stats(): Promise<BrandPortalStats> {
    return delay(mockBrandStats());
  }

  campaigns(): Promise<PublicCampaign[]> {
    return delay(mockBrandCampaigns());
  }

  async campaign(slug: string): Promise<PublicCampaign> {
    const found = mockBrandCampaigns().find((campaign) => campaign.slug === slug);
    if (!found) {
      await delay(null);
      throw new ApiError(404, 'NOT_FOUND', 'We could not find that campaign.');
    }
    return delay(found);
  }

  registrations(query: BrandRegistrationQuery = {}): Promise<BrandRegistration[]> {
    return delay(
      mockBrandRegistrations().filter(
        (row) =>
          (!query.campaignSlug || row.campaign.slug === query.campaignSlug) &&
          (!query.status || row.status === query.status) &&
          contains(row.creator.fullName, query.search),
      ),
    );
  }

  submissions(query: BrandSubmissionQuery = {}): Promise<BrandSubmission[]> {
    return delay(
      mockBrandSubmissions().filter(
        (row) =>
          (!query.campaignSlug || row.campaign.slug === query.campaignSlug) &&
          (!query.status || row.status === query.status) &&
          (contains(row.creator.fullName, query.search) || contains(row.postUrl, query.search)),
      ),
    );
  }
}
