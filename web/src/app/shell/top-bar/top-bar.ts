import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HERO } from '../../content/site';
import { ThemeToggle } from '../theme-toggle/theme-toggle';

/** Not sticky: it scrolls away with the page. The name repeats the hero <h1>, so it is hidden from screen readers. */
@Component({
  selector: 'app-top-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ThemeToggle],
  template: `
    <header class="top-bar">
      <span class="name" aria-hidden="true">{{ name }}</span>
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
  `,
})
export class TopBar {
  protected readonly name = HERO.name;
}
