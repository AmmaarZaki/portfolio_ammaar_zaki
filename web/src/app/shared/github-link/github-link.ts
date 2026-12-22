import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ExternalLink } from '../../content/site';

/**
 * A GitHub-logo button that opens a repo in a new tab. It has no visible text, so the link's
 * label ("View code on GitHub") is its accessible name and its tooltip.
 * The mark is GitHub's Octicon `mark-github` (MIT).
 */
@Component({
  selector: 'app-github-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './github-link.html',
  styleUrl: './github-link.css',
})
export class GithubLink {
  readonly link = input.required<ExternalLink>();
}
