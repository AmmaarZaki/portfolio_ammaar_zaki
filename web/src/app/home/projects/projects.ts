import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PROJECTS, PROJECTS_HEADING, PROJECTS_INTRO } from '../../content/projects';
import { HomeSection } from '../home-section/home-section';
import { ProjectCard } from './project-card';

@Component({
  selector: 'app-projects',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSection, ProjectCard],
  template: `
    <app-home-section headingId="projects" [heading]="heading">
      <p class="muted">{{ intro }}</p>
      <div class="grid">
        @for (project of projects; track project.name) {
          <app-project-card [project]="project" />
        }
      </div>
    </app-home-section>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
      gap: 1rem;
      margin-top: 1.5rem;
    }
  `,
})
export class Projects {
  protected readonly heading = PROJECTS_HEADING;
  protected readonly intro = PROJECTS_INTRO;
  protected readonly projects = PROJECTS;
}
