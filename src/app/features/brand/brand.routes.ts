import { Routes } from '@angular/router';
import {
  BrandPortalRepository,
  MockBrandPortalRepository,
} from '../../core/data/brand-portal-repository';

/**
 * The brand portal. Every page is read only.
 *
 * TEMPORARY PREVIEW: no guard, and the repository is pinned to mock data, so
 * anyone can open these pages to see what the backend needs to serve. Nothing
 * here reaches the API. When `/brand/*` and the BRAND role ship:
 * 1. add `canActivate: [brandGuard]` (`core/auth/brand-guard.ts`) to every child,
 * 2. drop the `providers` override so `useMockAdapters` picks the adapter,
 * 3. remove `isBrandPortalUrl` from the app shell and side nav.
 */
export const BRAND_ROUTES: Routes = [
  {
    path: '',
    providers: [{ provide: BrandPortalRepository, useClass: MockBrandPortalRepository }],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./brand-dashboard').then((module) => module.BrandDashboard),
        title: 'Brand dashboard - ClapOut Studio',
      },
      {
        path: 'campaigns',
        pathMatch: 'full',
        loadComponent: () => import('./brand-campaigns').then((module) => module.BrandCampaigns),
        title: 'Your campaigns - ClapOut Studio',
      },
      {
        path: 'campaigns/:slug',
        loadComponent: () =>
          import('./brand-campaign-detail').then((module) => module.BrandCampaignDetail),
        title: 'Campaign - ClapOut Studio',
      },
      {
        path: 'registrations',
        loadComponent: () =>
          import('./brand-registrations').then((module) => module.BrandRegistrations),
        title: 'Registrations - ClapOut Studio',
      },
      {
        path: 'submissions',
        loadComponent: () =>
          import('./brand-submissions').then((module) => module.BrandSubmissions),
        title: 'Submissions - ClapOut Studio',
      },
    ],
  },
];
