import { Component, computed, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { AuthService } from './core/auth/auth-service';
import { ONBOARDING_PATH } from './core/auth/onboarding-guard';
import { ThemeService } from './core/theme/theme-service';
import { SideNav } from './shared/layout/side-nav';
import { PublicFooter } from './shared/public/public-footer';
import { PublicNavbar } from './shared/public/public-navbar';
import { isBrandPortalUrl } from './core/routing/brand-preview';

@Component({
  imports: [ConfirmDialogModule, PublicFooter, PublicNavbar, RouterOutlet, SideNav, ToastModule],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly theme = inject(ThemeService);

  private readonly currentUrl = signal(this.router.url);

  /**
   * Chromeless routes — no nav of either kind. The auth pages (sign-in, sign-up,
   * password reset, the email verification link); the public brand onboarding
   * link, where a brand's representative arrives with no session and nothing to
   * navigate to; and the clipper's own onboarding page, where a fresh sign-up
   * lands to verify their email and finish setting up. Until those steps are
   * done there is nothing else for them to do, so the rail stays out of sight
   * and the page is the whole screen. (The name is kept because it predates the
   * non-auth entries.)
   */
  protected readonly isAuthRoute = computed(() => {
    const url = this.currentUrl();
    return (
      url.startsWith('/auth') || url.startsWith('/brand/onboard') || url.startsWith(ONBOARDING_PATH)
    );
  });
  /** TEMPORARY: the unguarded brand-portal preview, see `isBrandPortalUrl`. */
  private readonly isBrandPreview = computed(() => isBrandPortalUrl(this.currentUrl()));
  /**
   * Side nav is a signed-in (dashboard) affordance, and also frames the brand
   * portal preview so it reads as the studio for anyone viewing it.
   */
  protected readonly showSideNav = computed(
    () => !this.isAuthRoute() && (this.auth.isSignedIn() || this.isBrandPreview()),
  );
  /**
   * Anonymous visitors get the landing site's chrome — floating pill navbar and
   * dark footer — so the public campaign pages read as part of clapoutcreators.com
   * rather than the studio. The design has no signed-in variant of these pages,
   * so signed-in users keep the rail.
   */
  protected readonly showPublicChrome = computed(
    () => !this.isAuthRoute() && !this.auth.isSignedIn() && !this.isBrandPreview(),
  );

  constructor() {
    // The public pages replicate clapoutcreators.com, which renders at 1:1; the
    // studio's desktop scale (see `--ui-scale` in styles.css) would shrink them
    // 20% below the site a visitor just left. `body.co-public` restores 1:1.
    effect(() => {
      document.body.classList.toggle('co-public', this.showPublicChrome());
    });
    // Dark mode exists for the public pages only (it is the landing site's,
    // carried over); the signed-in studio has no dark theme, so the class
    // comes off the moment someone signs in.
    effect(() => {
      document.documentElement.classList.toggle(
        'co-dark',
        this.showPublicChrome() && this.theme.isDark(),
      );
    });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => this.currentUrl.set(event.urlAfterRedirects));
  }
}
