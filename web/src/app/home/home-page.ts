import { ChangeDetectionStrategy, Component } from '@angular/core';
import { About } from './about/about';
import { Contact } from './contact/contact';
import { Education } from './education/education';
import { Experience } from './experience/experience';
import { Hero } from './hero/hero';
import { Projects } from './projects/projects';
import { Skills } from './skills/skills';

@Component({
  selector: 'app-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Hero, About, Experience, Projects, Skills, Education, Contact],
  template: `
    <app-hero />
    <app-about />
    <app-experience />
    <app-projects />
    <app-skills />
    <app-education />
    <app-contact />
  `,
  styles: `
    /* A divider under every section but the last (Contact). */
    :host > :not(app-hero, :last-child) {
      display: block;
      border-bottom: 1px solid var(--line);
    }
  `,
})
export class HomePage {}
