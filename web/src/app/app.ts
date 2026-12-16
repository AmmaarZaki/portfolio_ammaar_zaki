import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SkipLink } from './shell/skip-link/skip-link';
import { TopBar } from './shell/top-bar/top-bar';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SkipLink, TopBar],
  template: `
    <app-skip-link />
    <app-top-bar />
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
export class AppShell {}
