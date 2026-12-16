import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';

export type ThemeName = 'dark' | 'light';

/**
 * The visit's colour theme. Dark by default on every page (the prerendered HTML is dark).
 * Switching lives only in memory for the rest of the visit: nothing is saved, so a reload starts dark.
 */
@Injectable({ providedIn: 'root' })
export class Theme {
  private readonly current = signal<ThemeName>('dark');
  readonly name = this.current.asReadonly();
  readonly isDark = computed(() => this.current() === 'dark');

  constructor() {
    const root = inject(DOCUMENT).documentElement;
    effect(() => {
      if (this.isDark()) {
        root.removeAttribute('data-theme');
      } else {
        root.setAttribute('data-theme', 'light');
      }
    });
  }

  toggle(): void {
    this.current.update((theme) => (theme === 'dark' ? 'light' : 'dark'));
  }
}
