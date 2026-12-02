import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { Compass } from '@primeicons/angular/compass';
import { Home } from '@primeicons/angular/home';
import { Inbox } from '@primeicons/angular/inbox';
import { Sidebar } from '@primeicons/angular/sidebar';
import { SignOut } from '@primeicons/angular/sign-out';
import { ButtonModule } from 'primeng/button';
import { DrawerModule } from 'primeng/drawer';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService } from '../../core/auth/auth-service';
import { isBrandPortalUrl } from '../../core/routing/brand-preview';
import { ClipperAvatar } from '../creator/clipper-avatar';
import { SolarIcon } from '../icons/solar-icon';

interface NavLink {
  label: string;
  path: string;
  /** Exact matching for parents whose children have their own entries. */
  exact: boolean;
  icon: 'clipboard' | 'compass' | 'home' | 'inbox' | 'shop' | 'video';
}

// Figma (clipper dashboard rail): home, then the Solar campaign and video glyphs.
const CREATOR_LINKS: NavLink[] = [
  { label: 'Dashboard', path: '/creator/dashboard', exact: false, icon: 'home' },
  { label: 'Campaigns', path: '/campaigns', exact: false, icon: 'clipboard' },
  { label: 'Submissions', path: '/creator/submissions', exact: false, icon: 'video' },
];

/** One slot of the phone tab bar; `action` is the raised orange circle. */
interface MobileTab {
  label: string;
  path: string;
  icon: 'home' | 'planet' | 'library';
  action: boolean;
}

/**
 * The three destinations a clipper has, left to right. Campaigns sits in the
 * middle as the raised action circle; the videos and wallet slots the Figma
 * board shows are not built and are not drawn.
 */
const CREATOR_MOBILE_TABS: MobileTab[] = [
  { label: 'Dashboard', path: '/creator/dashboard', icon: 'home', action: false },
  { label: 'Campaigns', path: '/campaigns', icon: 'planet', action: true },
  { label: 'Submissions', path: '/creator/submissions', icon: 'library', action: false },
];

// Order and glyphs follow the Figma rail: home → brands (shop) → campaigns
// (clipboard); registrations is our addition and keeps the compass glyph.
const ADMIN_LINKS: NavLink[] = [
  { label: 'Dashboard', path: '/admin/dashboard', exact: false, icon: 'home' },
  { label: 'Brands', path: '/admin/brands', exact: false, icon: 'shop' },
  { label: 'Campaigns', path: '/admin/campaigns', exact: false, icon: 'clipboard' },
  { label: 'Registrations', path: '/admin/registrations', exact: false, icon: 'compass' },
  { label: 'Submissions', path: '/admin/submissions', exact: false, icon: 'video' },
  { label: 'Inquiries', path: '/admin/inquiries', exact: false, icon: 'inbox' },
];

/**
 * The brand portal is read only and scoped to one brand: no Brands directory,
 * no Inquiries. Glyphs match the admin rail so both read as one build.
 */
const BRAND_LINKS: NavLink[] = [
  { label: 'Dashboard', path: '/brand/dashboard', exact: false, icon: 'home' },
  { label: 'Campaigns', path: '/brand/campaigns', exact: false, icon: 'clipboard' },
  { label: 'Registrations', path: '/brand/registrations', exact: false, icon: 'compass' },
  { label: 'Submissions', path: '/brand/submissions', exact: false, icon: 'video' },
];

/**
 * Signed-in shell as a left sidebar: brand mark, role-aware links, and the
 * session actions. The desktop shell uses the compact icon rail from the
 * dashboard reference, while mobile keeps a labelled drawer for scanability.
 */
@Component({
  imports: [
    ClipperAvatar,
    ButtonModule,
    Compass,
    DrawerModule,
    Home,
    Inbox,
    NgTemplateOutlet,
    RouterLink,
    RouterLinkActive,
    Sidebar,
    SignOut,
    SolarIcon,
    TooltipModule,
  ],
  selector: 'app-side-nav',
  styleUrl: './side-nav.css',
  templateUrl: './side-nav.html',
})
export class SideNav {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly user = this.auth.user;
  protected readonly isSignedIn = this.auth.isSignedIn;
  protected readonly isAdmin = this.auth.isAdmin;
  protected readonly isBrand = this.auth.isBrand;
  /**
   * TEMPORARY: on the unguarded brand-portal preview the brand links show
   * whoever is viewing, signed in or not. See `isBrandPortalUrl`.
   */
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  private readonly onBrandPortal = computed(
    () => this.isBrand() || isBrandPortalUrl(this.currentUrl()),
  );
  /** Admins and brands both have a home dashboard the logo links to. */
  protected readonly hasHomeDashboard = computed(() => this.isAdmin() || this.onBrandPortal());
  protected readonly roleLabel = computed(() => {
    if (this.isAdmin()) {
      return 'Admin';
    }
    return this.isBrand() ? 'Brand' : 'Creator';
  });
  protected readonly drawerOpen = signal(false);
  protected readonly userMenuOpen = signal(false);

  protected readonly links = computed(() => {
    if (this.onBrandPortal()) {
      return BRAND_LINKS;
    }
    return this.isAdmin() ? ADMIN_LINKS : CREATOR_LINKS;
  });
  /** The phone tab bar is a clipper affordance; admins and brands keep the drawer only. */
  protected readonly showMobileTabBar = computed(
    () => this.isSignedIn() && !this.hasHomeDashboard(),
  );
  protected readonly mobileTabs = CREATOR_MOBILE_TABS;
  /** Admins and brands land in their own section rather than public discovery. */
  protected readonly homeLink = computed(() => {
    if (this.onBrandPortal()) {
      return '/brand/dashboard';
    }
    return this.isAdmin() ? '/admin/dashboard' : '/campaigns';
  });

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  protected toggleUserMenu(): void {
    this.userMenuOpen.update((open) => !open);
  }

  /** The phone header chip: the name, or the email's local part for an account without one. */
  protected readonly displayName = computed(() => {
    const user = this.user();
    return user?.fullName?.trim() || user?.email.split('@')[0] || 'Your account';
  });

  protected initials(): string {
    const name = this.user()?.fullName.trim();
    if (!name) {
      return 'U';
    }
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }

  /** Signing out lands on the sign-in screen, so signing back in is one step away. */
  protected signOut(): void {
    this.drawerOpen.set(false);
    this.userMenuOpen.set(false);
    this.auth.signOut();
    void this.router.navigate(['/auth/sign-in']);
  }
}
