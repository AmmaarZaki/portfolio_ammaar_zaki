import { DOCUMENT, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HERO } from '../../content/site';
import { scrollToHeading } from '../../shared/scroll-to-heading';

@Component({
  selector: 'app-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgOptimizedImage],
  template: `
    <div class="hero">
      <img
        class="photo"
        [ngSrc]="hero.photo.src"
        [alt]="hero.photo.alt"
        width="168"
        height="168"
        priority
      />
      <h1 id="main-heading" class="name" tabindex="-1">{{ hero.name }}</h1>
      <p class="title-line">{{ hero.titleLine }}</p>
      <p class="badge">{{ hero.badge }}</p>
      <p class="intro">{{ hero.intro }}</p>
      <div class="actions">
        <div class="links">
          <a
            class="pill"
            [href]="hero.linkedIn.url"
            target="_blank"
            rel="noopener"
            [attr.aria-label]="hero.linkedIn.label"
          >
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
              />
            </svg>
          </a>
          <a
            class="pill"
            [href]="hero.gitHub.url"
            target="_blank"
            rel="noopener"
            [attr.aria-label]="hero.gitHub.label"
          >
            <svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path
                d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"
              />
            </svg>
          </a>
          <a class="pill" [href]="hero.cv.url" target="_blank" rel="noopener">{{
            hero.cv.label
          }}</a>
        </div>
        <a class="pill" href="#contact" (click)="goToContact($event)">
          <svg class="icon icon-stroke" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <path d="M4 7.5l8 5.5 8-5.5" />
          </svg>
          {{ hero.getInTouch }}
        </a>
      </div>
    </div>
  `,
  styles: `
    .hero {
      text-align: center;
      padding-top: 4rem;
    }

    .photo {
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid var(--surface);
      box-shadow: var(--shadow);
    }

    .name {
      margin: 1.5rem 0 0.25rem;
      font-size: 2.6rem;
      font-weight: 300;
      letter-spacing: 0.3em;
      text-transform: uppercase;
    }

    .title-line {
      margin: 0.25rem 0 1.25rem;
      color: var(--muted);
      font-size: 1.15rem;
      font-weight: 500;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .badge {
      display: inline-block;
      margin: 0;
      padding: 0.25rem 0.75rem;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      font-size: 0.85rem;
      font-weight: 600;
    }

    .intro {
      max-width: 600px;
      margin: 1.5rem auto 0;
    }

    /* Two rows: LinkedIn, GitHub and CV on one line at 360 px, then "Get in touch" under them. */
    .actions {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
      margin-top: 1.75rem;
    }

    .links {
      display: flex;
      justify-content: center;
      flex-wrap: nowrap;
      gap: 0.75rem;
    }

    .icon {
      flex: none;
      width: 18px;
      height: 18px;
      fill: currentColor;
    }

    .icon-stroke {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    @media (max-width: 600px) {
      .name {
        font-size: 1.8rem;
      }
    }
  `,
})
export class Hero {
  private readonly document = inject(DOCUMENT);
  protected readonly hero = HERO;

  /** "Get in touch" goes to the Contact heading, not the Name field (spec §3.4). */
  protected goToContact(event: Event): void {
    if (scrollToHeading(this.document, 'contact')) event.preventDefault();
  }
}
