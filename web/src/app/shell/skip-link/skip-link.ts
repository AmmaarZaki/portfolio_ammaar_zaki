import { ChangeDetectionStrategy, Component, DOCUMENT, inject } from '@angular/core';

/** First element on every page; moves focus to the page's <h1> (spec §3.5). */
@Component({
  selector: 'app-skip-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './skip-link.html',
  styleUrl: './skip-link.css',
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
