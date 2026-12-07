import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';

/**
 * Shown when a signed-in user reaches a route their role does not cover: a
 * creator on `/admin` or `/brand`, a brand user on creator pages. The way out
 * is the user's own home, not a page they cannot use either.
 */
@Component({
  imports: [RouterLink],
  selector: 'app-forbidden',
  template: `
    <main class="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 class="text-2xl font-semibold text-surface-900">You don't have access to this page</h1>
      <p class="mt-3 text-surface-600">
        This page is not part of your account. If you think you should have access, ask a ClapOut
        admin to check your account.
      </p>
      <a
        [routerLink]="home().path"
        class="mt-6 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-contrast no-underline"
        >{{ home().label }}</a
      >
    </main>
  `,
})
export class Forbidden {
  private readonly auth = inject(AuthService);

  protected readonly home = computed(() => {
    if (this.auth.isBrand()) {
      return { path: '/brand/dashboard', label: 'Go to your dashboard' };
    }
    if (this.auth.isAdmin()) {
      return { path: '/admin/dashboard', label: 'Go to your dashboard' };
    }
    return { path: '/campaigns', label: 'Browse campaigns' };
  });
}
