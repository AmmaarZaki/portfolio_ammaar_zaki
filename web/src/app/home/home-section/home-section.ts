import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * One home-page section. The `<h2>` carries the id the dock and "Get in touch" use,
 * and `tabindex="-1"` so script can move focus to it.
 */
@Component({
  selector: 'app-home-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section [attr.aria-labelledby]="headingId()">
      <h2 [id]="headingId()" tabindex="-1">{{ heading() }}</h2>
      <ng-content />
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    section {
      padding: 4.5rem 0;
    }

    h2 {
      margin: 0 0 1.5rem;
      color: var(--muted);
      font-size: 0.8rem;
      font-weight: 600;
      letter-spacing: 0.22em;
      text-transform: uppercase;
    }
  `,
})
export class HomeSection {
  readonly headingId = input.required<string>();
  readonly heading = input.required<string>();
}
