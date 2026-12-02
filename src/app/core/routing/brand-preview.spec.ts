import { isBrandPortalUrl } from './brand-preview';

describe('isBrandPortalUrl', () => {
  it.each(['/brand', '/brand/dashboard', '/brand/registrations?status=ACCEPTED'])(
    'treats %s as the portal',
    (url) => expect(isBrandPortalUrl(url)).toBe(true),
  );

  it.each(['/brand/onboard/abc123', '/brands', '/admin/brands', '/campaigns', '/'])(
    'does not treat %s as the portal',
    (url) => expect(isBrandPortalUrl(url)).toBe(false),
  );
});
