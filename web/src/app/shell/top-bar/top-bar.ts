import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BackNavigation } from '../back-navigation';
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
  imports: [ThemeToggle],
  templateUrl: './top-bar.html',
  styleUrl: './top-bar.css',
})
export class TopBar {
  protected readonly name = HERO.name;
  protected readonly back = inject(BackNavigation);
  private readonly routeData = injectShellRouteData();
  protected readonly backToHome = computed(() => this.routeData().backToHome === true);
}
