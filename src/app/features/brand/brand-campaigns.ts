import { Component, computed, inject, input, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { ApiError } from '../../core/api/api-error';
import { BrandPortalRepository } from '../../core/data/brand-portal-repository';
import { CampaignStatus, PublicCampaign } from '../../core/models/campaign';
import { CampaignCompactCard } from '../../shared/admin/campaign-compact-card';
import { PageHeader } from '../../shared/admin/page-header';

type LoadState = 'loading' | 'ready' | 'error';
export type BrandStatusFilter = 'ALL' | Exclude<CampaignStatus, 'DRAFT'>;

/**
 * Drafts are ClapOut's preparation work and never reach the brand portal, so
 * there is no Draft tab.
 */
export const BRAND_STATUS_FILTERS: { label: string; value: BrandStatusFilter }[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Upcoming', value: 'UPCOMING' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Closed', value: 'CLOSED' },
];

export function parseBrandStatus(raw: string | null | undefined): BrandStatusFilter {
  const value = (raw ?? '').toUpperCase();
  return BRAND_STATUS_FILTERS.some((tab) => tab.value === value)
    ? (value as BrandStatusFilter)
    : 'ALL';
}

const TAB_SELECTED = 'bg-[#EC612C] text-white';
const TAB_IDLE = 'bg-[#ECECEC] text-[#525252] hover:bg-[#E2E2E2]';

/** `/brand/campaigns`: the brand's own campaigns, filtered by `?status=`. Read only. */
@Component({
  imports: [ButtonModule, CampaignCompactCard, MessageModule, PageHeader, SkeletonModule],
  selector: 'app-brand-campaigns',
  templateUrl: './brand-campaigns.html',
})
export class BrandCampaigns {
  /** Bound from `?status=` via `withComponentInputBinding()`. */
  readonly status = input<string>();

  private readonly repository = inject(BrandPortalRepository);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly state = signal<LoadState>('loading');
  protected readonly campaigns = signal<PublicCampaign[]>([]);
  protected readonly errorMessage = signal('');
  protected readonly statusTabs = BRAND_STATUS_FILTERS;
  protected readonly skeletonCards = [0, 1, 2];

  protected readonly activeStatus = computed(() => parseBrandStatus(this.status()));
  protected readonly visibleCampaigns = computed(() => {
    const status = this.activeStatus();
    return status === 'ALL'
      ? this.campaigns()
      : this.campaigns().filter((campaign) => campaign.status === status);
  });

  constructor() {
    void this.load();
  }

  protected tabClass(value: BrandStatusFilter): string {
    return this.activeStatus() === value ? TAB_SELECTED : TAB_IDLE;
  }

  protected setStatus(value: BrandStatusFilter): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { status: value === 'ALL' ? null : value },
      queryParamsHandling: 'merge',
    });
  }

  protected async load(): Promise<void> {
    this.state.set('loading');
    this.errorMessage.set('');
    try {
      this.campaigns.set(await this.repository.campaigns());
      this.state.set('ready');
    } catch (error) {
      this.errorMessage.set(
        error instanceof ApiError ? error.message : 'We could not load your campaigns.',
      );
      this.state.set('error');
    }
  }
}
