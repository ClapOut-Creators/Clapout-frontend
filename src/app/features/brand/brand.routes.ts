import { Routes } from '@angular/router';
import { brandGuard } from '../../core/auth/brand-guard';

/**
 * The brand portal. Every page is read only and needs a BRAND session:
 * anonymous visitors go to sign-in, other roles get `/forbidden`. The guard is
 * navigation only; the API scopes every `/brand/*` response to the session's
 * brand. `BrandPortalRepository` comes from its root factory, so the app's
 * `useMockAdapters` setting picks the HTTP or mock adapter like every other
 * repository.
 */
export const BRAND_ROUTES: Routes = [
  {
    path: '',
    canActivateChild: [brandGuard],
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
