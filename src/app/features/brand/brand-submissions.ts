import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ApiError } from '../../core/api/api-error';
import { BrandPortalRepository } from '../../core/data/brand-portal-repository';
import { BrandSubmission, BrandSubmissionQuery } from '../../core/models/brand-portal';
import { SubmissionStatus } from '../../core/models/submission';
import {
  formatDate,
  formatViews,
  platformLabel,
  submissionStatusLabel,
  submissionStatusTone,
} from '../../core/util/campaign-format';
import { PageHeader } from '../../shared/admin/page-header';
import { downloadCsv, toCsv } from '../../shared/export/csv';
import { useBrandCampaignOptions } from './brand-campaign-options';

type LoadState = 'loading' | 'ready' | 'error';

const STATUSES: SubmissionStatus[] = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'PAID'];

function parseStatus(raw: string | undefined): SubmissionStatus | undefined {
  return STATUSES.find((status) => status === raw);
}

/**
 * `/brand/submissions`: clips creators posted for the brand's campaigns, with
 * the views ClapOut verified. Read only: verification and payouts are
 * ClapOut's, so there is no review or payout control and no payout details.
 * Filters live in the URL (`?campaign=&status=&search=`), applied server side.
 */
@Component({
  imports: [
    ButtonModule,
    FormsModule,
    InputTextModule,
    MessageModule,
    PageHeader,
    SelectModule,
    SkeletonModule,
    TableModule,
    TagModule,
  ],
  selector: 'app-brand-submissions',
  templateUrl: './brand-submissions.html',
})
export class BrandSubmissions {
  readonly campaign = input<string>();
  readonly status = input<string>();
  readonly search = input<string>();

  private readonly repository = inject(BrandPortalRepository);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly state = signal<LoadState>('loading');
  protected readonly rows = signal<BrandSubmission[]>([]);
  protected readonly errorMessage = signal('');
  protected readonly campaignOptions = useBrandCampaignOptions();
  protected readonly statusOptions = STATUSES.map((value) => ({
    label: submissionStatusLabel(value),
    value,
  }));
  protected readonly skeletonRows = [0, 1, 2, 3, 4];

  protected readonly query = computed<BrandSubmissionQuery>(() => ({
    campaignSlug: this.campaign() || undefined,
    status: parseStatus(this.status()),
    search: this.search()?.trim() || undefined,
  }));
  protected readonly hasFilters = computed(() =>
    Object.values(this.query()).some((value) => value !== undefined),
  );

  protected readonly formatDate = formatDate;
  protected readonly formatViews = formatViews;
  protected readonly platformLabel = platformLabel;
  protected readonly statusLabel = submissionStatusLabel;
  protected readonly statusTone = submissionStatusTone;

  constructor() {
    effect(() => {
      const query = this.query();
      untracked(() => void this.load(query));
    });
  }

  protected setFilter(key: 'campaign' | 'status' | 'search', value: string | null): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { [key]: value || null },
      queryParamsHandling: 'merge',
      replaceUrl: key === 'search',
    });
  }

  protected clearFilters(): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }

  protected retry(): void {
    void this.load(this.query());
  }

  protected exportCsv(): void {
    const csv = toCsv(
      ['Creator', 'Campaign', 'Platform', 'Post', 'Status', 'Verified views', 'Submitted'],
      this.rows().map((row) => [
        row.creator.fullName,
        row.campaign.title,
        platformLabel(row.platform),
        row.postUrl,
        submissionStatusLabel(row.status),
        row.verifiedViews ?? '',
        row.createdAt,
      ]),
    );
    downloadCsv('submissions.csv', csv);
  }

  private async load(query: BrandSubmissionQuery): Promise<void> {
    this.state.set('loading');
    this.errorMessage.set('');
    try {
      this.rows.set(await this.repository.submissions(query));
      this.state.set('ready');
    } catch (error) {
      this.rows.set([]);
      this.errorMessage.set(
        error instanceof ApiError ? error.message : 'We could not load submissions.',
      );
      this.state.set('error');
    }
  }
}
