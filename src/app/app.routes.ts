import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'campaigns' },
  {
    path: 'campaigns',
    loadChildren: () =>
      import('./features/campaigns/campaigns.routes').then((module) => module.CAMPAIGN_ROUTES),
  },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then((module) => module.AUTH_ROUTES),
  },
  {
    path: 'creator',
    loadChildren: () =>
      import('./features/creator/creator.routes').then((module) => module.CREATOR_ROUTES),
  },
  {
    path: 'admin',
    loadChildren: () =>
      import('./features/admin/admin.routes').then((module) => module.ADMIN_ROUTES),
  },
  {
    // Public, guard-free and chromeless: the token in the link is the whole
    // credential, so a brand's representative needs no ClapOut account.
    path: 'brand/onboard/:token',
    loadComponent: () =>
      import('./features/brand-onboarding/brand-onboarding').then((route) => route.BrandOnboarding),
    title: 'Set up your brand - ClapOut',
  },
  {
    // Listed after the public onboarding link so `brand/onboard/:token` never
    // reaches the guarded portal routes.
    path: 'brand',
    loadChildren: () =>
      import('./features/brand/brand.routes').then((module) => module.BRAND_ROUTES),
  },
  {
    path: 'terms',
    loadComponent: () => import('./features/legal/legal-page').then((m) => m.LegalPage),
    data: { title: 'Terms of Service', kind: 'terms' },
    title: 'Terms of Service - ClapOut',
  },
  {
    path: 'privacy',
    loadComponent: () => import('./features/legal/legal-page').then((m) => m.LegalPage),
    data: { title: 'Privacy Policy', kind: 'privacy' },
    title: 'Privacy Policy - ClapOut',
  },
  {
    path: 'forbidden',
    loadComponent: () => import('./features/forbidden/forbidden').then((route) => route.Forbidden),
    title: 'No access - ClapOut Studio',
  },
  {
    path: 'foundation',
    loadComponent: () =>
      import('./features/foundation/foundation-home').then((route) => route.FoundationHome),
    title: 'ClapOut Studio - Foundation',
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found').then((route) => route.NotFound),
    title: 'Page not found - ClapOut Studio',
  },
];
