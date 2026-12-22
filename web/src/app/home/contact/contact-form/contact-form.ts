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
import { CONTACT_FORM, CONTACT_LIMITS } from '../../../content/contact-form';
import { API_BASE_URL } from '../../../shared/api-base-url';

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
  templateUrl: './contact-form.html',
  styleUrl: './contact-form.css',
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
