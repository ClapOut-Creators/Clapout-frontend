import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  BrandPortalRepository,
  HttpBrandPortalRepository,
  MockBrandPortalRepository,
} from '../../core/data/brand-portal-repository';
import { mockBrandRegistrations } from '../../core/data/brand-portal-mock-data';
import { provideAppConfiguration } from '../../core/config/app-environment';
import { BrandRegistrations } from './brand-registrations';

function nextTask(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('BrandRegistrations', () => {
  afterEach(() => TestBed.resetTestingModule());

  async function render(url = '/brand/registrations') {
    const repository = {
      campaigns: vi.fn().mockResolvedValue([]),
      registrations: vi.fn().mockResolvedValue(mockBrandRegistrations()),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'brand/registrations', component: BrandRegistrations }],
          withComponentInputBinding(),
        ),
        { provide: BrandPortalRepository, useValue: repository },
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    await nextTask();
    harness.detectChanges();
    return { repository, element: harness.routeNativeElement as HTMLElement };
  }

  it('lists registrations read only, without creator contact details', async () => {
    const { element } = await render();

    expect(element.textContent).toContain('Ama Mensah');
    expect(element.querySelectorAll('tbody tr').length).toBe(9);
    // The only selects are the two filters; rows carry no status control.
    expect(element.querySelectorAll('tbody p-select').length).toBe(0);
    const headers = Array.from(element.querySelectorAll('thead th')).map((th) =>
      th.textContent?.trim(),
    );
    expect(headers).toEqual(['Creator', 'Campaign', 'Platform', 'Status', 'Applied']);
    expect(element.textContent).not.toMatch(/@clapout|Email|Phone|Payout/);
  });

  it('passes URL filters to the repository', async () => {
    const { repository } = await render(
      '/brand/registrations?campaign=ewale-clipping&status=ACCEPTED&search=ama',
    );

    expect(repository.registrations).toHaveBeenLastCalledWith({
      campaignSlug: 'ewale-clipping',
      status: 'ACCEPTED',
      search: 'ama',
    });
  });

  it('ignores an unknown status in the URL', async () => {
    const { repository } = await render('/brand/registrations?status=PAID');

    expect(repository.registrations).toHaveBeenLastCalledWith({
      campaignSlug: undefined,
      status: undefined,
      search: undefined,
    });
  });
});

describe('MockBrandPortalRepository', () => {
  it('filters registrations by campaign, status, and creator name', async () => {
    const repository = new MockBrandPortalRepository();

    const rows = await repository.registrations({
      campaignSlug: 'ewale-clipping',
      status: 'ACCEPTED',
      search: 'ama',
    });

    expect(rows.map((row) => row.creator.fullName)).toEqual(['Ama Mensah']);
  });

  it('answers 404 for a campaign that is not the brand’s', async () => {
    await expect(new MockBrandPortalRepository().campaign('someone-else')).rejects.toMatchObject({
      status: 404,
    });
  });

  it('keeps revenue per currency and counts unique creators', async () => {
    const stats = await new MockBrandPortalRepository().stats();

    expect(stats.totalRevenue).toEqual([{ currency: '₵', amount: 491.53 }]);
    expect(stats.totalCreators).toBe(7);
    expect(stats.registrationActivity).toHaveLength(21);
  });
});

describe('brand routes repository', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('guards every page and lets the app pick the live adapter', async () => {
    const { BRAND_ROUTES } = await import('./brand.routes');
    const { brandGuard } = await import('../../core/auth/brand-guard');
    expect(BRAND_ROUTES[0].canActivateChild).toEqual([brandGuard]);
    expect(BRAND_ROUTES[0].providers).toBeUndefined();

    TestBed.configureTestingModule({
      providers: [
        provideAppConfiguration({
          apiBaseUrl: '/api',
          apiReadiness: 'INTEGRATED',
          useMockAdapters: false,
        }),
        provideHttpClient(),
      ],
    });

    expect(TestBed.inject(BrandPortalRepository)).toBeInstanceOf(HttpBrandPortalRepository);
  });
});
