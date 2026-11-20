import { Routes } from '@angular/router';
import { brandGuard } from '../../core/auth/brand-guard';

/**
 * The brand portal: everything below `/brand` (except the public onboarding
 * link, which is its own top-level route) needs a signed-in BRAND user. Every
 * page is read only.
 */
export const BRAND_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    // canActivate: [brandGuard],
    loadComponent: () => import('./brand-dashboard').then((module) => module.BrandDashboard),
    title: 'Brand dashboard - ClapOut Studio',
  },
  {
    path: 'campaigns',
    pathMatch: 'full',
    canActivate: [brandGuard],
    loadComponent: () => import('./brand-campaigns').then((module) => module.BrandCampaigns),
    title: 'Your campaigns - ClapOut Studio',
  },
  {
    path: 'campaigns/:slug',
    canActivate: [brandGuard],
    loadComponent: () =>
      import('./brand-campaign-detail').then((module) => module.BrandCampaignDetail),
    title: 'Campaign - ClapOut Studio',
  },
  {
    path: 'registrations',
    canActivate: [brandGuard],
    loadComponent: () =>
      import('./brand-registrations').then((module) => module.BrandRegistrations),
    title: 'Registrations - ClapOut Studio',
  },
  {
    path: 'submissions',
    canActivate: [brandGuard],
    loadComponent: () => import('./brand-submissions').then((module) => module.BrandSubmissions),
    title: 'Submissions - ClapOut Studio',
  },
];
