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
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class AppShell {
  private readonly routeData = injectShellRouteData();
  /** Routes with `data: { dock: false }` (the 404 page) leave the Dock out (spec §3.1). */
  protected readonly showDock = computed(() => this.routeData().dock !== false);
}
