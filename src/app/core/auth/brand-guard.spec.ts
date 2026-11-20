import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Me, UserRole } from '../models/user';
import { AuthService } from './auth-service';
import { brandGuard } from './brand-guard';
import { creatorGuard } from './creator-guard';

function user(role: UserRole): Me {
  return {
    id: `${role.toLowerCase()}-1`,
    email: `${role.toLowerCase()}@clapout.test`,
    fullName: 'Test User',
    role,
    phone: null,
    whatsapp: null,
    socials: [],
    payout: null,
    communityJoinedAt: '2026-08-01T00:00:00.000Z',
    emailVerifiedAt: '2026-08-01T00:00:00.000Z',
    brandId: role === 'BRAND' ? 'brand-1' : null,
    createdAt: '2026-08-01T00:00:00.000Z',
  };
}

function authDouble(current: Me | null) {
  const me = signal<Me | null>(current);
  const isSignedIn = computed(() => me() !== null);
  return {
    user: me.asReadonly(),
    isSignedIn,
    isAdmin: computed(() => me()?.role === 'ADMIN'),
    isBrand: computed(() => me()?.role === 'BRAND'),
    whenSessionReady: () => Promise.resolve(),
  };
}

async function run(guard: typeof brandGuard, current: Me | null, url = '/brand/dashboard') {
  TestBed.configureTestingModule({
    providers: [{ provide: AuthService, useValue: authDouble(current) }],
  });
  const state = { url } as RouterStateSnapshot;
  const result = await TestBed.runInInjectionContext(() =>
    guard({} as ActivatedRouteSnapshot, state),
  );
  return result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : result;
}

describe('brandGuard', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('sends an anonymous visitor to sign-in, keeping the URL', async () => {
    expect(await run(brandGuard, null)).toBe('/auth/sign-in?returnUrl=%2Fbrand%2Fdashboard');
  });

  it('lets a brand user through', async () => {
    expect(await run(brandGuard, user('BRAND'))).toBe(true);
  });

  it.each<UserRole>(['CREATOR', 'ADMIN'])('forbids a signed-in %s', async (role) => {
    expect(await run(brandGuard, user(role))).toBe('/forbidden');
  });
});

describe('creatorGuard with a brand session', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('forbids a brand user from creator routes', async () => {
    expect(await run(creatorGuard, user('BRAND'), '/creator/dashboard')).toBe('/forbidden');
  });

  it('still lets a creator through', async () => {
    expect(await run(creatorGuard, user('CREATOR'), '/creator/dashboard')).toBe(true);
  });
});
