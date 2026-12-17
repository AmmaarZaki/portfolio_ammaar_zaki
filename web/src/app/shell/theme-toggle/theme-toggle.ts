import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Theme } from '../theme';

@Component({
  selector: 'app-theme-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      class="theme-toggle"
      type="button"
      [attr.aria-pressed]="theme.isDark()"
      (click)="theme.toggle()"
    >
      <span class="visually-hidden">Dark theme</span>
      @if (theme.isDark()) {
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path fill="currentColor" d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z" />
        </svg>
      } @else {
        <svg
          class="icon"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        >
          <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
          <path
            d="M12 2v2.2M12 19.8V22M2 12h2.2M19.8 12H22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"
          />
        </svg>
      }
    </button>
  `,
  styles: `
    .theme-toggle {
      display: inline-grid;
      place-items: center;
      width: 40px;
      height: 40px;
      padding: 0;
      border: 1px solid var(--control-line);
      border-radius: 50%;
      background: var(--surface);
      color: var(--text);
      cursor: pointer;
    }

    .theme-toggle:hover {
      color: var(--accent);
      border-color: var(--accent);
    }

    .icon {
      width: 20px;
      height: 20px;
    }

    @media (prefers-reduced-motion: no-preference) {
      .theme-toggle {
        transition:
          color 0.15s,
          border-color 0.15s;
      }
    }
  `,
})
export class ThemeToggle {
  protected readonly theme = inject(Theme);
}
