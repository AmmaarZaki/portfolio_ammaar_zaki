import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CASE_STUDY_LABELS } from '../../content/case-studies';
import { HERO } from '../../content/site';
import { injectShellRouteData } from '../shell-route-data';
import { ThemeToggle } from '../theme-toggle/theme-toggle';

/**
 * Not sticky: it scrolls away with the page. Home and 404 show the name, which repeats the hero
 * <h1> so is hidden from screen readers; a Case Study shows "← Back to home" instead (spec §3.4).
 */
@Component({
  selector: 'app-top-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ThemeToggle],
  template: `
    <header class="top-bar">
      @if (backToHome()) {
        <a class="back" routerLink="/">{{ backLabel }}</a>
      } @else {
        <span class="name" aria-hidden="true">{{ name }}</span>
      }
      <app-theme-toggle />
    </header>
  `,
  styles: `
    .top-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      max-width: 820px;
      margin: 0 auto;
      padding: 1.5rem;
    }

    .name {
      font-size: 0.95rem;
      font-weight: 300;
      letter-spacing: 0.3em;
      text-transform: uppercase;
    }

    .back {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      font-size: 0.92rem;
      font-weight: 600;
    }
  `,
})
export class TopBar {
  protected readonly name = HERO.name;
  protected readonly backLabel = CASE_STUDY_LABELS.backToHome;
  private readonly routeData = injectShellRouteData();
  protected readonly backToHome = computed(() => this.routeData().backToHome === true);
}
