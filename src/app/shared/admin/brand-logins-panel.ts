import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ApiError } from '../../core/api/api-error';
import { AdminRepository } from '../../core/data/admin-repository';
import { AdminBrandUser, BrandAccessLinkResult } from '../../core/models/brand';
import { formatDate } from '../../core/util/campaign-format';

type LoadState = 'loading' | 'ready' | 'error';

/** Why a create was refused, in the admin's words. */
export function brandLoginError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'EMAIL_TAKEN') {
      return 'That address already has a ClapOut account. Use a different email for the brand login.';
    }
    return error.message;
  }
  return 'We could not create this login. Please try again in a moment.';
}

/**
 * Brand detail: the logins that can open this brand's read-only portal at
 * `/brand/*`. An admin grants a login by email; the API emails the rep a
 * "choose a password" link (7 days). Until the rep sets one, the login shows
 * as "Invited" and the link can be sent again; every new link replaces the
 * last. Removing a login signs that rep out of the portal for good.
 */
@Component({
  imports: [
    ButtonModule,
    InputTextModule,
    MessageModule,
    ReactiveFormsModule,
    SkeletonModule,
    TableModule,
    TagModule,
  ],
  selector: 'app-brand-logins-panel',
  templateUrl: './brand-logins-panel.html',
})
export class BrandLoginsPanel {
  readonly brandId = input.required<string>();
  readonly brandName = input.required<string>();
  /** Prefills the form while the brand has no login yet. */
  readonly contactEmail = input<string | null>(null);
  readonly contactName = input<string | null>(null);

  private readonly admin = inject(AdminRepository);
  private readonly messages = inject(MessageService);
  private readonly confirmations = inject(ConfirmationService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly state = signal<LoadState>('loading');
  protected readonly users = signal<AdminBrandUser[]>([]);
  protected readonly errorMessage = signal('');
  protected readonly formOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal('');
  /** Ids with a resend or remove in flight, so their buttons disable. */
  protected readonly busyIds = signal<ReadonlySet<string>>(new Set());
  protected readonly skeletonRows = [0, 1];

  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(200)]],
    fullName: ['', [Validators.maxLength(120)]],
  });

  protected readonly hasUsers = computed(() => this.users().length > 0);
  protected readonly formatDate = formatDate;

  constructor() {
    effect(() => {
      const id = this.brandId();
      untracked(() => void this.load(id));
    });
  }

  protected reload(): void {
    void this.load(this.brandId());
  }

  protected openForm(): void {
    this.formError.set('');
    // The brand's own contact is the obvious first login; later ones start blank.
    const first = !this.hasUsers();
    this.form.reset({
      email: first ? (this.contactEmail() ?? '') : '',
      fullName: first ? (this.contactName() ?? '') : '',
    });
    this.formOpen.set(true);
  }

  protected closeForm(): void {
    this.formOpen.set(false);
    this.formError.set('');
  }

  protected emailInvalid(): boolean {
    const control = this.form.controls.email;
    return control.invalid && (control.touched || control.dirty);
  }

  protected isBusy(id: string): boolean {
    return this.busyIds().has(id);
  }

  protected async create(): Promise<void> {
    if (this.saving()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, fullName } = this.form.getRawValue();
    this.saving.set(true);
    this.formError.set('');
    try {
      const result = await this.admin.createBrandUser(this.brandId(), {
        email: email.trim(),
        ...(fullName.trim() ? { fullName: fullName.trim() } : {}),
      });
      this.users.update((rows) => [...rows, result.user]);
      this.formOpen.set(false);
      this.announceLink(result, 'Login created');
    } catch (error) {
      this.formError.set(brandLoginError(error));
    } finally {
      this.saving.set(false);
    }
  }

  protected async resend(user: AdminBrandUser): Promise<void> {
    if (this.isBusy(user.id)) {
      return;
    }
    this.setBusy(user.id, true);
    try {
      const result = await this.admin.sendBrandUserLink(this.brandId(), user.id);
      this.users.update((rows) => rows.map((row) => (row.id === user.id ? result.user : row)));
      this.announceLink(result, 'Link sent');
    } catch (error) {
      this.messages.add({
        severity: 'error',
        summary: 'Could not send a new link',
        detail: error instanceof ApiError ? error.message : 'Please try again in a moment.',
      });
    } finally {
      this.setBusy(user.id, false);
    }
  }

  protected confirmRemove(user: AdminBrandUser): void {
    this.confirmations.confirm({
      header: 'Remove login',
      message: `Remove ${user.email}? They will no longer be able to open the ${this.brandName()} dashboard.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Remove',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => void this.remove(user),
    });
  }

  private async remove(user: AdminBrandUser): Promise<void> {
    this.setBusy(user.id, true);
    try {
      await this.admin.deleteBrandUser(this.brandId(), user.id);
      this.users.update((rows) => rows.filter((row) => row.id !== user.id));
      this.messages.add({
        severity: 'success',
        summary: 'Login removed',
        detail: `${user.email} can no longer open this dashboard.`,
      });
    } catch (error) {
      this.messages.add({
        severity: 'error',
        summary: 'Could not remove this login',
        detail: error instanceof ApiError ? error.message : 'Please try again in a moment.',
      });
    } finally {
      this.setBusy(user.id, false);
    }
  }

  /** A failed email still leaves a valid link, so it is a warning, not an error. */
  private announceLink(result: BrandAccessLinkResult, summary: string): void {
    if (result.emailSent) {
      this.messages.add({
        severity: 'success',
        summary,
        detail: `We emailed ${result.user.email} a link to choose a password. It works until ${formatDate(result.linkExpiresAt)}.`,
      });
      return;
    }
    this.messages.add({
      severity: 'warn',
      summary: `${summary}, but the email did not send`,
      detail: result.emailError
        ? `${result.emailError} Try "Send new link" once that is fixed.`
        : 'Try "Send new link" in a moment.',
      life: 10000,
    });
  }

  private setBusy(id: string, busy: boolean): void {
    this.busyIds.update((ids) => {
      const next = new Set(ids);
      if (busy) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }

  private async load(brandId: string): Promise<void> {
    this.state.set('loading');
    this.errorMessage.set('');
    try {
      this.users.set(await this.admin.brandUsers(brandId));
      this.state.set('ready');
    } catch (error) {
      this.users.set([]);
      this.errorMessage.set(
        error instanceof ApiError ? error.message : 'We could not load this brand’s logins.',
      );
      this.state.set('error');
    }
  }
}
