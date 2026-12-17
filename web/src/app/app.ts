import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Dock } from './shell/dock/dock';
import { injectShellRouteData } from './shell/shell-route-data';
import { SkipLink } from './shell/skip-link/skip-link';
import { TopBar } from './shell/top-bar/top-bar';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SkipLink, TopBar, Dock],
  template: `
    <app-skip-link />
    <app-top-bar />
    @if (showDock()) {
      <app-dock />
    }
    <main>
      <router-outlet />
    </main>
  `,
  styles: `
    main {
      max-width: 820px;
      margin: 0 auto;
      padding: 0 1.5rem 7rem;
    }

    @media (max-width: 600px) {
      main {
        padding-inline: 1rem;
      }
    }
  `,
})
export class AppShell {
  private readonly routeData = injectShellRouteData();
  /** Routes with `data: { dock: false }` (the 404 page) leave the Dock out (spec §3.1). */
  protected readonly showDock = computed(() => this.routeData().dock !== false);
}
