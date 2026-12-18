import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { CONTACT_FORM, CONTACT_LIMITS } from '../../content/contact-form';
import { API_BASE_URL } from '../../shared/api-base-url';

type SubmitState = 'idle' | 'sending' | 'sent' | 'failed' | 'rate-limited';

/** The required fields, in page order. */
const REQUIRED_FIELDS = ['name', 'email', 'message'] as const;
type RequiredField = (typeof REQUIRED_FIELDS)[number];

/** Required, and more than whitespace. */
function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { required: true };
}

/**
 * The Contact form (spec §3.4): posts camelCase JSON to `${apiBaseUrl}/api/contact` with `fetch`
 * (no HttpClient, to keep the initial bundle small). Typed text stays on failure.
 */
@Component({
  selector: 'app-contact-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="field">
        <label for="contact-name">{{ copy.labels.name }}</label>
        <input
          id="contact-name"
          formControlName="name"
          autocomplete="name"
          aria-required="true"
          [maxlength]="limits.name"
          [attr.aria-invalid]="showError('name')"
          [attr.aria-describedby]="showError('name') ? 'contact-name-error' : null"
        />
        @if (showError('name')) {
          <p class="error" id="contact-name-error">{{ copy.errors.name }}</p>
        }
      </div>

      <div class="field">
        <label for="contact-email">{{ copy.labels.email }}</label>
        <input
          id="contact-email"
          type="email"
          formControlName="email"
          autocomplete="email"
          aria-required="true"
          [maxlength]="limits.email"
          [attr.aria-invalid]="showError('email')"
          [attr.aria-describedby]="showError('email') ? 'contact-email-error' : null"
        />
        @if (showError('email')) {
          <p class="error" id="contact-email-error">{{ copy.errors.email }}</p>
        }
      </div>

      <div class="field">
        <label for="contact-company"
          >{{ copy.labels.company }} <span class="muted">{{ copy.labels.companyHint }}</span></label
        >
        <input
          id="contact-company"
          formControlName="company"
          autocomplete="organization"
          [maxlength]="limits.company"
        />
      </div>

      <div class="field">
        <label for="contact-message">{{ copy.labels.message }}</label>
        <textarea
          id="contact-message"
          formControlName="message"
          aria-required="true"
          [maxlength]="limits.message"
          [attr.aria-invalid]="showError('message')"
          [attr.aria-describedby]="showError('message') ? 'contact-message-error' : null"
        ></textarea>
        @if (showError('message')) {
          <p class="error" id="contact-message-error">{{ copy.errors.message }}</p>
        }
      </div>

      <!-- Honeypot: off-screen, not display:none, so bots still fill it in. -->
      <div class="hp" aria-hidden="true">
        <input name="website" formControlName="website" autocomplete="off" tabindex="-1" />
      </div>

      <button type="submit" class="primary" [disabled]="state() === 'sending'">
        {{ state() === 'sending' ? copy.sending : copy.send }}
      </button>

      <p class="status" [class.ok]="state() === 'sent'" role="status">
        @switch (state()) {
          @case ('sent') {
            {{ copy.sent }}
          }
          @case ('failed') {
            {{ copy.failed }}
          }
          @case ('rate-limited') {
            {{ copy.rateLimited }}
          }
        }
      </p>
    </form>
  `,
  styles: `
    form {
      display: grid;
      gap: 0.9rem;
      max-width: 560px;
      margin: 1.5rem 0;
    }

    .field {
      display: grid;
      gap: 0.3rem;
    }

    label {
      font-size: 0.85rem;
      font-weight: 600;
    }

    input,
    textarea {
      font: inherit;
      padding: 0.65rem 0.8rem;
      border-radius: 8px;
      border: 1px solid var(--control-line);
      background: var(--surface);
      color: var(--text);
    }

    textarea {
      min-height: 130px;
      resize: vertical;
    }

    .error {
      margin: 0;
      color: var(--accent);
      font-size: 0.85rem;
    }

    .hp {
      position: absolute;
      left: -9999px;
    }

    button.primary {
      justify-self: start;
      min-height: 44px;
      font: inherit;
      font-weight: 600;
      padding: 0.7rem 1.4rem;
      border: 0;
      border-radius: 8px;
      background: var(--accent);
      color: var(--bg);
      cursor: pointer;
      transition: opacity 0.15s;
    }

    button.primary:hover {
      opacity: 0.9;
    }

    button.primary:disabled {
      cursor: default;
      opacity: 0.7;
    }

    .status {
      margin: 0;
    }

    .status.ok {
      color: var(--accent);
      font-weight: 600;
    }
  `,
})
export class ContactForm {
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  protected readonly copy = CONTACT_FORM;
  protected readonly limits = CONTACT_LIMITS;
  protected readonly state = signal<SubmitState>('idle');
  private readonly submitted = signal(false);

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', notBlank],
    email: ['', [Validators.required, Validators.email]],
    company: [''],
    message: ['', notBlank],
    website: [''],
  });

  protected showError(name: RequiredField): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  protected async submit(): Promise<void> {
    if (this.state() === 'sending') return;
    this.submitted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstError();
      return;
    }

    this.state.set('sending');
    this.state.set(await this.post(this.form.getRawValue()));
    if (this.state() === 'sent') {
      this.form.reset();
      this.submitted.set(false);
    }
  }

  /**
   * Moves focus to the first field in error once its message is on the page, so a screen reader
   * reads the field's label and its error (WCAG 3.3.1).
   */
  private focusFirstError(): void {
    const first = REQUIRED_FIELDS.find((name) => this.form.controls[name].invalid);
    if (!first) return;
    afterNextRender(() => this.host.querySelector<HTMLElement>(`#contact-${first}`)?.focus(), {
      injector: this.injector,
    });
  }

  private async post(body: ReturnType<typeof this.form.getRawValue>): Promise<SubmitState> {
    try {
      const response = await fetch(`${this.apiBaseUrl}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (response.ok) return 'sent';
      return response.status === 429 ? 'rate-limited' : 'failed';
    } catch {
      return 'failed';
    }
  }
}
