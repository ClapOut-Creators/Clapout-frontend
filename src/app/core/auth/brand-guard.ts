import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth-service';

/**
 * Brand-portal routes (`/brand/*`). Anonymous visitors are sent to sign-in with
 * a `returnUrl`; signed-in users of any other role get `/forbidden` rather than
 * a sign-in loop they could never escape.
 *
 * This is navigation only. Which brand's data comes back is decided by the API
 * from the session, never by anything the client sends.
 */
export const brandGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.whenSessionReady();

  if (!auth.isSignedIn()) {
    return router.createUrlTree(['/auth/sign-in'], {
      queryParams: { returnUrl: state.url },
    });
  }

  return auth.isBrand() || router.createUrlTree(['/forbidden']);
};
