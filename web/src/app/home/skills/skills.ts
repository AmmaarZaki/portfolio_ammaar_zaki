import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SKILL_GROUPS, SKILLS_HEADING } from '../../content/skills';
import { HomeSection } from '../home-section/home-section';

@Component({
  selector: 'app-skills',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSection],
  template: `
    <app-home-section headingId="skills" [heading]="heading">
      @for (group of groups; track group.name) {
        <h3 class="muted">{{ group.name }}</h3>
        <ul class="chips" role="list">
          @for (skill of group.skills; track skill) {
            <li class="chip">{{ skill }}</li>
          }
        </ul>
      }
    </app-home-section>
  `,
  styles: `
    h3 {
      margin: 1.5rem 0 1rem;
      font-size: 1rem;
      font-weight: 400;
    }

    h3:first-of-type {
      margin-top: 0;
    }
  `,
})
export class Skills {
  protected readonly heading = SKILLS_HEADING;
  protected readonly groups = SKILL_GROUPS;
}
