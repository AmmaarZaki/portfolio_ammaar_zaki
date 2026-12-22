import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PROJECT_LABELS, Project } from '../../../content/projects';
import { GithubLink } from '../../../shared/github-link/github-link';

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
  templateUrl: './project-card.html',
  styleUrl: './project-card.css',
})
export class ProjectCard {
  readonly project = input.required<Project>();

  protected readonly labels = PROJECT_LABELS;
  protected readonly ids = computed(() => {
    const base = `project-${this.project().code.url.split('/').pop()}`;
    return { title: `${base}-title`, blurb: `${base}-blurb` };
  });
}
