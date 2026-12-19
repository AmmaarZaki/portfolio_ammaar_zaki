import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PROJECT_LABELS, Project } from '../../content/projects';
import { GithubLink } from '../../shared/github-link';

/**
 * A Project with a Project Page works like a Case Study card: the `<a>` wraps only the name
 * (WCAG 2.5.3) and its ::after overlay stretches the click area over the card. The GitHub and
 * demo buttons sit above the overlay, so they still open on their own.
 */
@Component({
  selector: 'app-project-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, GithubLink],
  host: { '[class.has-page]': '!!project().page' },
  template: `
    @let p = project();
    <h3>
      @if (p.page) {
        <a
          class="card-title"
          [routerLink]="['/projects', p.page]"
          [attr.aria-labelledby]="ids().title"
          [attr.aria-describedby]="ids().blurb"
          ><span [id]="ids().title">{{ p.name }}</span></a
        >
      } @else {
        {{ p.name }}
      }
    </h3>
    <p [id]="ids().blurb">{{ p.blurb }}</p>
    <ul class="chips" role="list">
      @for (chip of p.chips; track chip) {
        <li class="chip">{{ chip }}</li>
      }
    </ul>
    <div class="actions">
      <app-github-link class="above" [link]="p.code" />
      @if (p.demo; as demo) {
        <a class="btn ghost above" [href]="demo.url" target="_blank" rel="noopener">{{
          demo.label
        }}</a>
      }
      @if (p.page) {
        <span class="read-more" aria-hidden="true">{{ labels.readMore }}</span>
      }
    </div>
    @if (p.demo; as demo) {
      <p class="wake">{{ demo.note }}</p>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding: 1.25rem;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: var(--surface);
    }

    :host(.has-page:hover) {
      border-color: var(--accent);
    }

    @media (prefers-reduced-motion: no-preference) {
      :host(.has-page) {
        transition: border-color 0.15s;
      }
    }

    h3 {
      margin: 0;
      font-size: 1.1rem;
    }

    .card-title {
      color: var(--text);
    }

    .card-title::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 12px;
    }

    .card-title:hover {
      text-decoration: none;
    }

    /* The focus ring goes round the whole card, not just the name. */
    .card-title:focus-visible {
      outline: none;
    }

    .card-title:focus-visible::after {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    p {
      margin: 0;
    }

    .chip {
      padding: 0.2rem 0.6rem;
      font-size: 0.78rem;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
      margin-top: auto;
      padding-top: 0.5rem;
    }

    /* Above the card link's overlay. */
    .above {
      position: relative;
      z-index: 1;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0 1rem;
      border: 1px solid var(--accent);
      border-radius: 8px;
      background: var(--accent);
      color: var(--bg);
      font-size: 0.88rem;
      font-weight: 600;
    }

    .btn.ghost {
      background: transparent;
      color: var(--accent);
    }

    .btn:hover {
      text-decoration: none;
      opacity: 0.9;
    }

    .read-more {
      margin-left: auto;
      color: var(--accent);
      font-size: 0.88rem;
      font-weight: 600;
    }

    .wake {
      color: var(--muted);
      font-size: 0.78rem;
    }
  `,
})
export class ProjectCard {
  readonly project = input.required<Project>();

  protected readonly labels = PROJECT_LABELS;
  protected readonly ids = computed(() => {
    const base = `project-${this.project().code.url.split('/').pop()}`;
    return { title: `${base}-title`, blurb: `${base}-blurb` };
  });
}
