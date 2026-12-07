import { TestBed } from '@angular/core/testing';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ApiError } from '../../core/api/api-error';
import { AdminRepository } from '../../core/data/admin-repository';
import { AdminBrandUser, BrandAccessLinkResult } from '../../core/models/brand';
import { BrandLoginsPanel, brandLoginError } from './brand-logins-panel';

function login(overrides: Partial<AdminBrandUser> = {}): AdminBrandUser {
  return {
    id: 'user-1',
    email: 'rep@ewale.test',
    fullName: 'Esi Rep',
    activatedAt: null,
    createdAt: '2026-12-01T09:00:00.000Z',
    ...overrides,
  };
}

function linkResult(user: AdminBrandUser, emailSent = true): BrandAccessLinkResult {
  return {
    user,
    emailSent,
    linkExpiresAt: '2026-12-08T09:00:00.000Z',
    ...(emailSent ? {} : { emailError: 'Domain not verified.' }),
  };
}

describe('brandLoginError', () => {
  it('explains a taken address in plain words', () => {
    expect(brandLoginError(new ApiError(409, 'EMAIL_TAKEN', 'Email taken.'))).toContain(
      'already has a ClapOut account',
    );
  });

  it('passes other API messages through and falls back for unknown errors', () => {
    expect(brandLoginError(new ApiError(404, 'BRAND_NOT_FOUND', 'Brand not found.'))).toBe(
      'Brand not found.',
    );
    expect(brandLoginError(new Error('boom'))).toContain('could not create');
  });
});

describe('BrandLoginsPanel', () => {
  let users: AdminBrandUser[];
  const admin = {
    brandUsers: vi.fn(async () => users),
    createBrandUser: vi.fn(),
    sendBrandUserLink: vi.fn(),
    deleteBrandUser: vi.fn(async () => undefined),
  };
  const messages = { add: vi.fn() };
  const confirmations = { confirm: vi.fn() };

  async function render() {
    await TestBed.configureTestingModule({
      imports: [BrandLoginsPanel],
      providers: [
        { provide: AdminRepository, useValue: admin },
        { provide: MessageService, useValue: messages },
        { provide: ConfirmationService, useValue: confirmations },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(BrandLoginsPanel);
    fixture.componentRef.setInput('brandId', 'brand-1');
    fixture.componentRef.setInput('brandName', 'E-WALE');
    fixture.componentRef.setInput('contactEmail', 'contact@ewale.test');
    fixture.componentRef.setInput('contactName', 'Kofi Contact');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  function button(element: HTMLElement, label: string): HTMLButtonElement {
    const found = Array.from(element.querySelectorAll('button')).find(
      (candidate) => candidate.textContent?.trim() === label,
    );
    if (!found) {
      throw new Error(`No "${label}" button`);
    }
    return found;
  }

  beforeEach(() => {
    users = [];
    vi.clearAllMocks();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('loads the logins for the brand and shows each status', async () => {
    users = [login(), login({ id: 'user-2', email: 'ops@ewale.test', activatedAt: '2026-12-02' })];
    const { element } = await render();

    expect(admin.brandUsers).toHaveBeenCalledWith('brand-1');
    const text = element.textContent ?? '';
    expect(text).toContain('rep@ewale.test');
    expect(text).toContain('Invited');
    expect(text).toContain('Active');
  });

  it('prefills the first login with the brand contact and creates it', async () => {
    const created = login({ email: 'contact@ewale.test', fullName: 'Kofi Contact' });
    admin.createBrandUser.mockResolvedValue(linkResult(created));
    const { fixture, element } = await render();

    expect(element.textContent).toContain('No one can sign in yet');
    button(element, 'Add login').click();
    fixture.detectChanges();

    const email = element.querySelector<HTMLInputElement>('#admin-brand-login-email');
    expect(email?.value).toBe('contact@ewale.test');

    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(admin.createBrandUser).toHaveBeenCalledWith('brand-1', {
      email: 'contact@ewale.test',
      fullName: 'Kofi Contact',
    });
    expect(element.textContent).toContain('contact@ewale.test');
    expect(messages.add).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }));
  });

  it('keeps the form open with a clear message when the address is taken', async () => {
    admin.createBrandUser.mockRejectedValue(new ApiError(409, 'EMAIL_TAKEN', 'Email taken.'));
    const { fixture, element } = await render();

    button(element, 'Add login').click();
    fixture.detectChanges();
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(element.querySelector('form')).toBeTruthy();
    expect(element.textContent).toContain('already has a ClapOut account');
  });

  it('does not submit an invalid email', async () => {
    const { fixture, element } = await render();
    button(element, 'Add login').click();
    fixture.detectChanges();

    const email = element.querySelector<HTMLInputElement>('#admin-brand-login-email')!;
    email.value = 'not-an-email';
    email.dispatchEvent(new Event('input'));
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(admin.createBrandUser).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Enter a valid email address');
  });

  it('warns, rather than fails, when a resent link could not be emailed', async () => {
    users = [login()];
    admin.sendBrandUserLink.mockResolvedValue(linkResult(login(), false));
    const { fixture, element } = await render();

    button(element, 'Send new link').click();
    await fixture.whenStable();

    expect(admin.sendBrandUserLink).toHaveBeenCalledWith('brand-1', 'user-1');
    expect(messages.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'warn', detail: expect.stringContaining('Domain') }),
    );
  });

  it('removes a login only after confirmation', async () => {
    users = [login()];
    const { fixture, element } = await render();

    button(element, 'Remove').click();
    expect(admin.deleteBrandUser).not.toHaveBeenCalled();

    const { accept } = confirmations.confirm.mock.calls[0][0] as { accept: () => void };
    accept();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(admin.deleteBrandUser).toHaveBeenCalledWith('brand-1', 'user-1');
    expect(element.textContent).toContain('No one can sign in yet');
  });
});
