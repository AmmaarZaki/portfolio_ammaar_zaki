import { ChangeDetectionStrategy, Component, DOCUMENT, inject } from '@angular/core';

/** First element on every page; moves focus to the page's <h1> (spec §3.5). */
@Component({
  selector: 'app-skip-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<a class="skip-link" href="#main-heading" (click)="skip($event)">Skip to content</a>`,
  styles: `
    .skip-link {
      position: absolute;
      left: 1rem;
      top: -4rem;
      z-index: 50;
      padding: 0.6rem 1rem;
      border-radius: 8px;
      background: var(--accent);
      color: var(--bg);
      font-weight: 600;
    }

    .skip-link:focus {
      top: 1rem;
      text-decoration: none;
    }
  `,
})
export class SkipLink {
  private readonly document = inject(DOCUMENT);

  protected skip(event: Event): void {
    const heading = this.document.querySelector<HTMLElement>('h1');
    if (!heading) {
      return;
    }
    event.preventDefault();
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'center' });
  }
}
