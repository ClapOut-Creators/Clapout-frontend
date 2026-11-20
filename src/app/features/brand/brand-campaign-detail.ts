import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { ProgressBarModule } from 'primeng/progressbar';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';
import { ApiError } from '../../core/api/api-error';
import { BrandPortalRepository } from '../../core/data/brand-portal-repository';
import { PublicCampaign } from '../../core/models/campaign';
import {
  budgetPercent,
  campaignStatusLabel,
  campaignStatusTone,
  formatDateTime,
  formatMoney,
  hasBudget,
  platformLabel,
} from '../../core/util/campaign-format';
import { PageHeader } from '../../shared/admin/page-header';
import { StatCard } from '../../shared/admin/stat-card';

type LoadState = 'loading' | 'ready' | 'not-found' | 'error';

interface CampaignCounts {
  registrations: number;
  accepted: number;
  submissions: number;
  approved: number;
}

/**
 * `/brand/campaigns/:slug`: one of the brand's campaigns, read only. A slug the
 * API does not return for this brand (missing, or another brand's) gets the
 * same not-found state, so the page never confirms another brand's campaign.
 */
@Component({
  imports: [
    ButtonModule,
    MessageModule,
    PageHeader,
    ProgressBarModule,
    RouterLink,
    SkeletonModule,
    StatCard,
    TagModule,
  ],
  selector: 'app-brand-campaign-detail',
  templateUrl: './brand-campaign-detail.html',
})
export class BrandCampaignDetail {
  /** Route param, bound via `withComponentInputBinding()`. */
  readonly slug = input.required<string>();

  private readonly repository = inject(BrandPortalRepository);

  protected readonly state = signal<LoadState>('loading');
  protected readonly campaign = signal<PublicCampaign | null>(null);
  protected readonly counts = signal<CampaignCounts | null>(null);
  protected readonly errorMessage = signal('');

  protected readonly platforms = computed(
    () => this.campaign()?.platforms.map(platformLabel).join(', ') || '—',
  );

  protected readonly budgetPercent = budgetPercent;
  protected readonly campaignStatusLabel = campaignStatusLabel;
  protected readonly campaignStatusTone = campaignStatusTone;
  protected readonly formatDateTime = formatDateTime;
  protected readonly formatMoney = formatMoney;
  protected readonly hasBudget = hasBudget;

  constructor() {
    effect(() => {
      const slug = this.slug();
      untracked(() => void this.load(slug));
    });
  }

  protected retry(): void {
    void this.load(this.slug());
  }

  private async load(slug: string): Promise<void> {
    this.state.set('loading');
    this.errorMessage.set('');
    try {
      const [campaign, registrations, submissions] = await Promise.all([
        this.repository.campaign(slug),
        this.repository.registrations({ campaignSlug: slug }),
        this.repository.submissions({ campaignSlug: slug }),
      ]);
      this.campaign.set(campaign);
      this.counts.set({
        registrations: registrations.length,
        accepted: registrations.filter((row) => row.status === 'ACCEPTED').length,
        submissions: submissions.length,
        approved: submissions.filter((row) => row.status === 'APPROVED' || row.status === 'PAID')
          .length,
      });
      this.state.set('ready');
    } catch (error) {
      this.campaign.set(null);
      this.counts.set(null);
      if (error instanceof ApiError && (error.isNotFound || error.status === 403)) {
        this.state.set('not-found');
        return;
      }
      this.errorMessage.set(
        error instanceof ApiError ? error.message : 'We could not load this campaign.',
      );
      this.state.set('error');
    }
  }
}
