import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Role } from '../../content/experience';

@Component({
  selector: 'app-role-entry',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="title">{{ role().title }}</p>
    <p class="muted">{{ role().dates }}</p>
    <ul>
      @for (highlight of role().highlights; track $index) {
        <li>{{ highlight }}</li>
      }
    </ul>
    <ng-content />
  `,
  styles: `
    :host {
      display: block;
      margin: 1.25rem 0 0 0.25rem;
      padding: 0.25rem 0 0.25rem 1.25rem;
      border-left: 2px solid var(--line);
    }

    p {
      margin: 0;
    }

    .title {
      font-weight: 600;
    }

    ul {
      margin: 0.5rem 0 0;
      padding-left: 1.1rem;
    }
  `,
})
export class RoleEntry {
  readonly role = input.required<Role>();
}
