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
import { BrandRegistration, BrandRegistrationQuery } from '../../core/models/brand-portal';
import { RegistrationStatus } from '../../core/models/registration';
import {
  formatDate,
  platformLabel,
  registrationStatusLabel,
  registrationStatusTone,
} from '../../core/util/campaign-format';
import { PageHeader } from '../../shared/admin/page-header';
import { downloadCsv, toCsv } from '../../shared/export/csv';
import { useBrandCampaignOptions } from './brand-campaign-options';

type LoadState = 'loading' | 'ready' | 'error';

const STATUSES: RegistrationStatus[] = ['SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED'];

function parseStatus(raw: string | undefined): RegistrationStatus | undefined {
  return STATUSES.find((status) => status === raw);
}

/**
 * `/brand/registrations`: every creator application to the brand's campaigns.
 * Read only: decisions are ClapOut's, so there is no status control. Filters
 * live in the URL (`?campaign=&status=&search=`) and are applied server side.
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
  selector: 'app-brand-registrations',
  templateUrl: './brand-registrations.html',
})
export class BrandRegistrations {
  readonly campaign = input<string>();
  readonly status = input<string>();
  readonly search = input<string>();

  private readonly repository = inject(BrandPortalRepository);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly state = signal<LoadState>('loading');
  protected readonly rows = signal<BrandRegistration[]>([]);
  protected readonly errorMessage = signal('');
  protected readonly campaignOptions = useBrandCampaignOptions();
  protected readonly statusOptions = STATUSES.map((value) => ({
    label: registrationStatusLabel(value),
    value,
  }));
  protected readonly skeletonRows = [0, 1, 2, 3, 4];

  protected readonly query = computed<BrandRegistrationQuery>(() => ({
    campaignSlug: this.campaign() || undefined,
    status: parseStatus(this.status()),
    search: this.search()?.trim() || undefined,
  }));
  protected readonly hasFilters = computed(() =>
    Object.values(this.query()).some((value) => value !== undefined),
  );

  protected readonly formatDate = formatDate;
  protected readonly platformLabel = platformLabel;
  protected readonly statusLabel = registrationStatusLabel;
  protected readonly statusTone = registrationStatusTone;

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
      ['Creator', 'Campaign', 'Platform', 'Account', 'Status', 'Applied'],
      this.rows().map((row) => [
        row.creator.fullName,
        row.campaign.title,
        platformLabel(row.platform),
        row.accountUrl,
        registrationStatusLabel(row.status),
        row.createdAt,
      ]),
    );
    downloadCsv('registrations.csv', csv);
  }

  private async load(query: BrandRegistrationQuery): Promise<void> {
    this.state.set('loading');
    this.errorMessage.set('');
    try {
      this.rows.set(await this.repository.registrations(query));
      this.state.set('ready');
    } catch (error) {
      this.rows.set([]);
      this.errorMessage.set(
        error instanceof ApiError ? error.message : 'We could not load registrations.',
      );
      this.state.set('error');
    }
  }
}
