import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChevronRight } from '@primeicons/angular/chevron-right';
import { Clock } from '@primeicons/angular/clock';
import { Home } from '@primeicons/angular/home';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { ProgressBarModule } from 'primeng/progressbar';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';
import { ApiError } from '../../core/api/api-error';
import { BrandPortalRepository } from '../../core/data/brand-portal-repository';
import { BrandPortalStats } from '../../core/models/brand-portal';
import { PublicCampaign } from '../../core/models/campaign';
import {
  budgetPercent,
  campaignStatusLabel,
  campaignStatusTone,
  formatDateTime,
  formatMoney,
  totalsLabel,
} from '../../core/util/campaign-format';
import { BarChart } from '../../shared/charts/bar-chart';

type DashboardState = 'loading' | 'ready' | 'error';

interface StatCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
}

/** How many campaigns the "Recent campaigns" card shows. */
const RECENT_CAMPAIGN_COUNT = 3;

/** '11 Aug', compact enough for a 21-column axis. */
function compactDay(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function timestamp(iso: string | null | undefined): number {
  if (!iso) {
    return 0;
  }
  const parsed = new Date(iso).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatCount(value: number | null | undefined): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toLocaleString('en-GB') : '—';
}

/**
 * Brand home: the admin dashboard's layout scoped to one brand, trimmed to what
 * a brand acts on. Money comes first, then campaign and creator totals. There
 * is no review queue, no "Need Attention" panel, and no brand count: those are
 * ClapOut's operations, not the brand's. Read only.
 */
@Component({
  imports: [
    BarChart,
    ButtonModule,
    ChevronRight,
    Clock,
    Home,
    MessageModule,
    ProgressBarModule,
    RouterLink,
    SkeletonModule,
    TagModule,
  ],
  selector: 'app-brand-dashboard',
  templateUrl: './brand-dashboard.html',
})
export class BrandDashboard {
  private readonly repository = inject(BrandPortalRepository);

  protected readonly state = signal<DashboardState>('loading');
  protected readonly stats = signal<BrandPortalStats | null>(null);
  protected readonly campaigns = signal<PublicCampaign[]>([]);
  protected readonly errorMessage = signal<string>('');
  protected readonly skeletonCards = [0, 1, 2, 3];
  protected readonly skeletonRows = [0, 1, 2];

  protected readonly subtitle = computed(() => {
    const name = this.stats()?.brandName;
    return name
      ? `Track ${name}'s revenue, campaigns, and creator registrations.`
      : 'Track your revenue, campaigns, and creator registrations.';
  });

  protected readonly statCards = computed<StatCard[]>(() => {
    const stats = this.stats();
    if (!stats) {
      return [];
    }
    return [
      { key: 'revenue', label: 'Total revenue', value: totalsLabel(stats.totalRevenue) },
      {
        key: 'published',
        label: 'Published campaigns',
        value: formatCount(stats.publishedCampaigns),
      },
      {
        key: 'registrations',
        label: 'New registrations (7d)',
        value: formatCount(stats.newRegistrations7d),
      },
      { key: 'creators', label: 'Total creators', value: formatCount(stats.totalCreators) },
    ];
  });

  private readonly activity = computed(() => this.stats()?.registrationActivity ?? []);
  protected readonly activityTotal = computed(() =>
    this.activity().reduce((total, point) => total + point.count, 0),
  );
  protected readonly hasActivity = computed(() => this.activityTotal() > 0);
  protected readonly activityLabels = computed(() =>
    this.activity().map((point) => compactDay(point.date)),
  );
  protected readonly activityValues = computed(() => this.activity().map((point) => point.count));

  /** Registrations older than the activity window. */
  protected readonly oldRegistrationTotal = computed(() => {
    const total = this.stats()?.totalRegistrations;
    return total === undefined ? '—' : formatCount(Math.max(0, total - this.activityTotal()));
  });
  protected readonly newRegistrationTotal = computed(() => formatCount(this.activityTotal()));

  protected readonly activitySummary = computed(() => {
    const points = this.activity();
    if (points.length === 0) {
      return 'No registration activity has been recorded for this period.';
    }
    const first = compactDay(points[0].date);
    const last = compactDay(points[points.length - 1].date);
    return `${formatCount(this.activityTotal())} new registrations from ${first} to ${last}.`;
  });

  protected readonly activityAriaLabel = computed(
    () => `Bar chart of new registrations per day over the last ${this.activity().length} days.`,
  );

  protected readonly recentCampaigns = computed(() =>
    [...this.campaigns()]
      .sort((left, right) => timestamp(right.updatedAt) - timestamp(left.updatedAt))
      .slice(0, RECENT_CAMPAIGN_COUNT),
  );

  protected readonly budgetPercent = budgetPercent;
  protected readonly campaignStatusLabel = campaignStatusLabel;
  protected readonly campaignStatusTone = campaignStatusTone;
  protected readonly formatDateTime = formatDateTime;
  protected readonly formatMoney = formatMoney;

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.state.set('loading');
    this.errorMessage.set('');
    try {
      const [stats, campaigns] = await Promise.all([
        this.repository.stats(),
        this.repository.campaigns(),
      ]);
      this.stats.set(stats);
      this.campaigns.set(campaigns);
      this.state.set('ready');
    } catch (error) {
      this.stats.set(null);
      this.campaigns.set([]);
      this.errorMessage.set(
        error instanceof ApiError ? error.message : 'We could not load your dashboard.',
      );
      this.state.set('error');
    }
  }
}
