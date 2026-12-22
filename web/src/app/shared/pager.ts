import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BackNavigation } from '../shell/back-navigation';

const PAGER_LABELS = {
  previous: '← Previous',
  next: 'Next →',
  homeBefore: '← Back to home',
  homeAfter: 'Back to home →',
} as const;

/** A page the pager leads to. `label` is the link's accessible name, which says which page it is. */
export interface PagerLink {
  readonly path: string;
  readonly label: string;
}

/**
 * The links under a Case Study or a Project Page: Previous on the left and Next on the right. They
 * depend only on the page's position, not on how the visitor got here. Past either end is home,
 * reached the same way as through the top bar's Back link.
 */
@Component({
  selector: 'app-pager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @let home = backNavigation.top();
    <nav class="pager" [attr.aria-label]="name()">
      @if (previous(); as link) {
        <a [routerLink]="link.path" [attr.aria-label]="link.label">{{ labels.previous }}</a>
      } @else {
        <a [href]="home.href" (click)="backNavigation.follow(home, $event)">{{
          labels.homeBefore
        }}</a>
      }
      @if (next(); as link) {
        <a [routerLink]="link.path" [attr.aria-label]="link.label">{{ labels.next }}</a>
      } @else {
        <a [href]="home.href" (click)="backNavigation.follow(home, $event)">{{
          labels.homeAfter
        }}</a>
      }
    </nav>
  `,
  styles: `
    .pager {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 1rem;
      margin-top: 3rem;
      padding-top: 1.5rem;
      border-top: 1px solid var(--line);
    }

    a {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      font-size: 0.92rem;
      font-weight: 600;
    }
  `,
})
export class Pager {
  /** The navigation's accessible name. */
  readonly name = input.required<string>();
  readonly previous = input.required<PagerLink | undefined>();
  readonly next = input.required<PagerLink | undefined>();

  protected readonly labels = PAGER_LABELS;
  protected readonly backNavigation = inject(BackNavigation);
}
