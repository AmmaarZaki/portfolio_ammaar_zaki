import { ChangeDetectionStrategy, Component, OnDestroy, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { NOT_FOUND } from '../content/not-found';

/**
 * Served for any unknown URL (Static Web Apps rewrites 404s to /404/index.html), so it gets
 * `noindex` and no canonical link or link preview (spec §3.1, §3.6).
 */
@Component({
  selector: 'app-not-found-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="not-found">
      <h1 id="main-heading" class="heading" tabindex="-1">{{ copy.heading }}</h1>
      <a class="pill" routerLink="/">{{ copy.backToHome }}</a>
    </div>
  `,
  styles: `
    .not-found {
      text-align: center;
      padding-top: 4rem;
    }

    .heading {
      margin: 0 0 1.75rem;
      font-size: 1.8rem;
      font-weight: 400;
    }

    /* Same pill as the hero's "Get in touch". */
    .pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 44px;
      padding: 0 1.1rem;
      border: 1px solid var(--line);
      border-radius: 999px;
      background: var(--surface);
      color: var(--text);
      font-size: 0.92rem;
      font-weight: 500;
      white-space: nowrap;
      box-shadow: var(--shadow);
    }

    .pill:hover {
      color: var(--accent);
      border-color: var(--accent);
      text-decoration: none;
    }

    @media (prefers-reduced-motion: no-preference) {
      .pill {
        transition:
          color 0.15s,
          border-color 0.15s;
      }
    }
  `,
})
export class NotFoundPage implements OnDestroy {
  protected readonly copy = NOT_FOUND;
  private readonly meta = inject(Meta);

  constructor() {
    this.meta.updateTag({ name: 'robots', content: 'noindex' });
  }

  ngOnDestroy(): void {
    this.meta.removeTag('name="robots"');
  }
}
