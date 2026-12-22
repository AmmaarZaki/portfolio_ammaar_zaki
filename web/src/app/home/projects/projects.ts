import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PROJECTS, PROJECTS_HEADING, PROJECTS_INTRO } from '../../content/projects';
import { HomeSection } from '../home-section/home-section';
import { ProjectCard } from './project-card/project-card';

@Component({
  selector: 'app-projects',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSection, ProjectCard],
  templateUrl: './projects.html',
  styleUrl: './projects.css',
})
export class Projects {
  protected readonly heading = PROJECTS_HEADING;
  protected readonly intro = PROJECTS_INTRO;
  protected readonly projects = PROJECTS;
}
