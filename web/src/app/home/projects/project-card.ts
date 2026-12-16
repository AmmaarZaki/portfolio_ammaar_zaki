import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Project } from '../../content/projects';

@Component({
  selector: 'app-project-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3>{{ project().name }}</h3>
    <p>{{ project().blurb }}</p>
    <ul class="chips" role="list">
      @for (chip of project().chips; track chip) {
        <li class="chip">{{ chip }}</li>
      }
    </ul>
    <div class="actions">
      <a class="btn" [href]="project().code.url" target="_blank" rel="noopener">
        {{ project().code.label }}
      </a>
      @if (project().demo; as demo) {
        <a class="btn ghost" [href]="demo.url" target="_blank" rel="noopener">{{ demo.label }}</a>
      }
    </div>
    @if (project().demo; as demo) {
      <p class="wake">{{ demo.note }}</p>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding: 1.25rem;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: var(--surface);
    }

    h3 {
      margin: 0;
      font-size: 1.1rem;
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
      gap: 0.5rem;
      margin-top: auto;
      padding-top: 0.5rem;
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

    .wake {
      color: var(--muted);
      font-size: 0.78rem;
    }
  `,
})
export class ProjectCard {
  readonly project = input.required<Project>();
}
