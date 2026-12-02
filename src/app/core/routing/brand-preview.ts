/**
 * TEMPORARY: the brand portal (`/brand/*`) is open without a sign-in while the
 * backend has no BRAND role or `/brand/*` endpoints. It renders mock data only,
 * so the backend team can see what to build. Restore `brandGuard` on the brand
 * routes and delete this helper (and its callers) once the API ships.
 *
 * The public onboarding link `/brand/onboard/:token` is not part of the portal.
 */
export function isBrandPortalUrl(url: string): boolean {
  const path = url.split(/[?#]/)[0];
  return (path === '/brand' || path.startsWith('/brand/')) && !path.startsWith('/brand/onboard');
}
