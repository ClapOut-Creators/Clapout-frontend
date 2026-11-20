import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiError } from '../../core/api/api-error';
import { BrandPortalRepository } from '../../core/data/brand-portal-repository';
import { mockBrandCampaigns } from '../../core/data/brand-portal-mock-data';
import { BrandPortalStats } from '../../core/models/brand-portal';
import { BrandDashboard } from './brand-dashboard';

const stats: BrandPortalStats = {
  brandName: 'E-WALE',
  totalRevenue: [{ currency: '₵', amount: 491.53 }],
  publishedCampaigns: 3,
  newRegistrations7d: 4,
  totalRegistrations: 20,
  totalCreators: 7,
  registrationActivity: [
    { date: '2026-08-11', count: 4 },
    { date: '2026-08-12', count: 5 },
    { date: '2026-08-13', count: 8 },
  ],
};

function repositoryDouble(overrides: Partial<BrandPortalRepository> = {}) {
  return {
    stats: vi.fn().mockResolvedValue(stats),
    campaigns: vi.fn().mockResolvedValue(mockBrandCampaigns()),
    ...overrides,
  };
}

function nextTask(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('BrandDashboard', () => {
  beforeAll(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class ResizeObserver {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
      },
    );
  });

  afterAll(() => vi.unstubAllGlobals());
  afterEach(() => TestBed.resetTestingModule());

  async function render(repository = repositoryDouble()) {
    await TestBed.configureTestingModule({
      imports: [BrandDashboard],
      providers: [provideRouter([]), { provide: BrandPortalRepository, useValue: repository }],
    }).compileComponents();

    const fixture = TestBed.createComponent(BrandDashboard);
    fixture.detectChanges();
    await fixture.whenStable();
    await nextTask();
    fixture.detectChanges();
    return { repository, element: fixture.nativeElement as HTMLElement, fixture };
  }

  it('leads with total revenue, then the campaign and creator totals', async () => {
    const { element } = await render();

    const labels = Array.from(element.querySelectorAll('dl > div > dt')).map((dt) =>
      dt.textContent?.trim(),
    );
    expect(labels).toEqual([
      'Total revenue',
      'Published campaigns',
      'New registrations (7d)',
      'Total creators',
    ]);
    expect(element.querySelector('dl > div > dd')?.textContent?.replace(/\s+/g, '')).toBe(
      '₵491.53',
    );
  });

  it('leaves out the admin-only sections and actions', async () => {
    const { element } = await render();

    expect(element.textContent).not.toContain('Awaiting review');
    expect(element.textContent).not.toContain('Total brands');
    expect(element.textContent).not.toContain('Need Attention');
    expect(element.textContent).not.toContain('Create campaign');
    expect(element.querySelector('a[href^="/admin"]')).toBeNull();
  });

  it('shows activity and the brand campaigns, linking into the brand portal', async () => {
    const { element } = await render();

    expect(element.textContent).toContain("Track E-WALE's revenue");
    expect(element.textContent).toContain('17 new registrations from 11 Aug to 13 Aug.');
    expect(element.textContent).toContain('E-WALE Clipping');
    expect(
      element.querySelector('a[href="/brand/campaigns/ewale-clipping"]')?.textContent,
    ).toContain('View details');
    expect(element.querySelector('a[href="/brand/registrations"]')).toBeTruthy();
  });

  it('shows an empty state when the brand has no campaigns', async () => {
    const { element } = await render(
      repositoryDouble({ campaigns: vi.fn().mockResolvedValue([]) }),
    );

    expect(element.textContent).toContain('No campaigns yet');
  });

  it('shows the error and retries on request', async () => {
    const repository = repositoryDouble({
      stats: vi
        .fn()
        .mockRejectedValueOnce(new ApiError(500, 'SERVER_ERROR', 'Service unavailable.'))
        // No activity, so no chart: ECharts cannot tear down a canvas jsdom never drew.
        .mockResolvedValue({ ...stats, registrationActivity: [] }),
    });
    const { element, fixture } = await render(repository);

    expect(element.textContent).toContain('Service unavailable.');

    element.querySelector<HTMLButtonElement>('p-button button')?.click();
    await fixture.whenStable();
    await nextTask();
    fixture.detectChanges();

    expect(repository.stats).toHaveBeenCalledTimes(2);
    expect(element.textContent).toContain('Total revenue');
    expect(element.textContent).toContain('No registration activity yet.');
  });
});
