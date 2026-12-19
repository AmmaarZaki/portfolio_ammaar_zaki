import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { DOCK, DockSection, SectionId } from '../../content/dock';
import { prefersSmoothScroll } from '../../shared/prefers-smooth-scroll';
import { scrollToHeading } from '../../shared/scroll-to-heading';

/** The hero's <h1>: About goes to the top of the page and focuses it. */
const HERO_HEADING_ID = 'main-heading';
/** How long a hover-opened dock stays open after the mouse leaves. */
const HOVER_CLOSE_MS = 700;
/** The smallest the open links' text and padding shrink to (as a share of their CSS size) to fit. */
const MIN_FIT = 0.75;

type OpenedBy = 'hover' | 'click' | 'focus';

/**
 * The hybrid dock (spec §3.4 "Dock"): closed, a capsule naming the current section; open, the six
 * section links. Fixed to the bottom by CSS but placed straight after the top bar in the HTML.
 */
@Component({
  selector: 'app-dock',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
    '(keydown.escape)': 'onEscape()',
    '(window:resize)': 'onResize()',
  },
  template: `
    <nav
      class="dock"
      [class.open]="open()"
      [attr.aria-label]="copy.navLabel"
      (pointerenter)="onPointerEnter($event)"
      (pointerleave)="onPointerLeave()"
      (focusin)="onFocusIn($event)"
      (focusout)="onFocusOut($event)"
    >
      <button
        class="capsule"
        type="button"
        [attr.aria-expanded]="open()"
        aria-controls="dock-links"
        (click)="openAndFocus('click', 'current')"
      >
        {{ capsuleLabel() }}<span class="visually-hidden">{{ copy.openHint }}</span>
      </button>
      <div class="links" id="dock-links">
        @for (section of copy.sections; track section.id) {
          <a
            [href]="href(section)"
            [attr.aria-current]="onHome() && current() === section.id ? 'location' : null"
            (click)="choose(section.id, $event)"
            >{{ section.label }}</a
          >
        }
      </div>
    </nav>
  `,
  styles: `
    .dock {
      position: fixed;
      bottom: 1.25rem;
      left: 50%;
      transform: translateX(-50%);
      z-index: 10;
      display: flex;
      gap: 0.25rem;
      padding: 0.4rem;
      border: 1px solid var(--line);
      border-radius: 999px;
      background: color-mix(in srgb, var(--surface) 85%, transparent);
      backdrop-filter: blur(12px);
      box-shadow: var(--shadow);
    }

    .capsule {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.45rem 1rem;
      border: 0;
      border-radius: 999px;
      background: transparent;
      color: var(--text);
      font: inherit;
      font-size: 0.9rem;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
    }

    .capsule::before {
      content: '';
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--accent);
    }

    .links {
      display: contents;
    }

    .dock:not(.open) .links,
    .dock.open .capsule {
      display: none;
    }

    /* --fit is set by fitLinks() when the system font is too wide for the links to fit. */
    a {
      padding: 0.55rem calc(1rem * var(--fit, 1));
      border-radius: 999px;
      color: var(--muted);
      font-size: calc(0.9rem * var(--fit, 1));
      font-weight: 600;
      white-space: nowrap;
      transition: color 0.15s;
    }

    a:hover {
      color: var(--text);
      text-decoration: none;
    }

    a[aria-current] {
      background: var(--accent);
      color: var(--bg);
    }

    @media (max-width: 600px) {
      .dock.open {
        left: 0.5rem;
        right: 0.5rem;
        transform: none;
        justify-content: space-between;
        gap: 0;
        padding: 0.3rem;
      }

      a {
        padding: 0.5rem calc(clamp(0.3rem, 1.1vw, 0.45rem) * var(--fit, 1));
        font-size: calc(clamp(0.68rem, 3.1vw, 0.78rem) * var(--fit, 1));
      }
    }
  `,
})
export class Dock {
  protected readonly copy = DOCK;
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly open = signal(false);
  protected readonly current = signal<SectionId>('about');

  private openedBy: OpenedBy | null = null;
  private closeTimer?: ReturnType<typeof setTimeout>;
  /** Set between a pointerdown inside the dock and its pointerup, so that focus from a click doesn't count as keyboard focus. */
  private pointerDown = false;
  /** Set while script returns focus to the capsule, so that doesn't reopen the dock. */
  private refocusing = false;
  private spy?: IntersectionObserver;

  private readonly path = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => {
        // A new page: watch its sections once it has rendered (browser only).
        afterNextRender(() => this.watchSections(), { injector: this.injector });
        return this.readPath();
      }),
    ),
    { initialValue: this.readPath() },
  );
  protected readonly onHome = computed(() => this.path() === '/');

  protected readonly capsuleLabel = computed(() =>
    this.onHome()
      ? DOCK.sections.find((s) => s.id === this.current())!.label
      : this.path().startsWith('/projects/')
        ? DOCK.projectLabel
        : DOCK.caseStudyLabel,
  );

  constructor() {
    afterNextRender(() => this.watchSections());
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.closeTimer);
      this.spy?.disconnect();
    });
  }

  protected href(section: DockSection): string {
    if (section.id === 'about') return this.onHome() ? `#${HERO_HEADING_ID}` : '/';
    return `${this.onHome() ? '' : '/'}#${section.id}`;
  }

  /** Opens the dock and, once the links are shown, focuses one of them. */
  protected openAndFocus(by: OpenedBy, target: 'current' | 'first' | 'last'): void {
    this.setOpen(true, by);
    afterNextRender(
      () => {
        const links = [...this.nav().querySelectorAll<HTMLElement>('.links a')];
        const link =
          target === 'first'
            ? links[0]
            : target === 'last'
              ? links[links.length - 1]
              : (this.nav().querySelector<HTMLElement>('.links [aria-current]') ?? links[0]);
        link?.focus();
      },
      { injector: this.injector },
    );
  }

  protected choose(id: SectionId, event: MouseEvent): void {
    // Let the browser handle "open in new tab" and the like.
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    this.setOpen(false);
    if (this.onHome()) {
      this.goTo(id);
      return;
    }
    void this.router.navigateByUrl(id === 'about' ? '/' : `/#${id}`).then((navigated) => {
      if (navigated) afterNextRender(() => this.goTo(id), { injector: this.injector });
    });
  }

  protected onPointerEnter(event: PointerEvent): void {
    const canHover =
      this.document.defaultView?.matchMedia?.('(hover: hover) and (pointer: fine)').matches ??
      false;
    if (canHover && event.pointerType === 'mouse' && !this.open()) {
      this.setOpen(true, 'hover');
    } else if (this.openedBy === 'hover') {
      clearTimeout(this.closeTimer);
    }
  }

  protected onPointerLeave(): void {
    if (this.openedBy === 'hover' && !this.nav().contains(this.document.activeElement)) {
      clearTimeout(this.closeTimer);
      this.closeTimer = setTimeout(() => this.setOpen(false), HOVER_CLOSE_MS);
    }
  }

  /**
   * Keyboard focus arriving on the closed capsule opens the dock and moves into the links.
   * A focus Angular replays from before hydration counts only if that element still has focus:
   * otherwise the replay, which can come after the visitor has moved on (or closed the dock with
   * Escape), would pop the dock open and pull focus into it.
   */
  protected onFocusIn(event: FocusEvent): void {
    if (this.open() || this.pointerDown || this.refocusing) return;
    if (event.target !== this.document.activeElement) return;
    const from = event.relatedTarget as Node | null;
    const backwards =
      !!from && !!(this.nav().compareDocumentPosition(from) & Node.DOCUMENT_POSITION_FOLLOWING);
    this.openAndFocus('focus', backwards ? 'last' : 'first');
  }

  /** Tabbing out closes it. Clicks outside on nothing focusable are handled by pointerdown. */
  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null;
    if (this.open() && to && !this.nav().contains(to)) this.setOpen(false);
  }

  protected onEscape(): void {
    if (!this.open()) return;
    this.setOpen(false);
    afterNextRender(
      () => {
        this.refocusing = true;
        this.nav().querySelector<HTMLElement>('.capsule')?.focus();
        this.refocusing = false;
      },
      { injector: this.injector },
    );
  }

  protected onDocumentPointerDown(event: Event): void {
    if (this.nav().contains(event.target as Node)) {
      // A click or tap inside keeps a hover-opened dock open.
      this.pointerDown = true;
      this.document.addEventListener('pointerup', () => (this.pointerDown = false), {
        once: true,
      });
      if (this.openedBy === 'hover') this.setOpen(true, 'click');
    } else if (this.open()) {
      this.setOpen(false);
    }
  }

  protected onResize(): void {
    if (this.open()) this.fitLinks();
  }

  private setOpen(open: boolean, by: OpenedBy | null = null): void {
    clearTimeout(this.closeTimer);
    this.openedBy = open ? by : null;
    this.open.set(open);
    if (open) afterNextRender(() => this.fitLinks(), { injector: this.injector });
  }

  /**
   * The site uses the system font stack, so how wide the six labels are depends on the visitor's
   * fonts (Linux and Android fall back to wider ones than Segoe UI). If the open links overflow the
   * dock, shrink their text and padding together until they fit, down to MIN_FIT.
   */
  private fitLinks(): void {
    const nav = this.nav();
    nav.style.removeProperty('--fit');
    if (nav.scrollWidth <= nav.clientWidth) return;
    // Text width scales with font size, so start from the overflow ratio, then step down to absorb rounding.
    let fit = Math.max(MIN_FIT, Math.floor((nav.clientWidth / nav.scrollWidth) * 100) / 100);
    nav.style.setProperty('--fit', String(fit));
    while (nav.scrollWidth > nav.clientWidth && fit > MIN_FIT) {
      fit = Math.max(MIN_FIT, Math.round((fit - 0.01) * 100) / 100);
      nav.style.setProperty('--fit', String(fit));
    }
  }

  /** Scrolls to a section and focuses its heading; About goes to the top and focuses the hero <h1>. */
  private goTo(id: SectionId): void {
    this.current.set(id);
    if (id !== 'about') {
      scrollToHeading(this.document, id);
      return;
    }
    const view = this.document.defaultView;
    view?.scrollTo({ top: 0, behavior: prefersSmoothScroll(view) ? 'smooth' : 'auto' });
    this.document.getElementById(HERO_HEADING_ID)?.focus({ preventScroll: true });
  }

  /** Scroll spy: the section crossing the middle of the viewport is current; the hero counts as About. */
  private watchSections(): void {
    this.spy?.disconnect();
    const view = this.document.defaultView;
    if (!this.onHome() || !view || !('IntersectionObserver' in view)) return;
    const ids = new Map<Element, SectionId>();
    const hero = this.document.getElementById(HERO_HEADING_ID)?.parentElement;
    if (hero) ids.set(hero, 'about');
    for (const { id } of DOCK.sections) {
      const section = this.document.getElementById(id)?.closest('section');
      if (section) ids.set(section, id);
    }
    this.spy = new view.IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) this.current.set(ids.get(entry.target)!);
        }
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    ids.forEach((_, element) => this.spy!.observe(element));
  }

  private nav(): HTMLElement {
    return this.host.nativeElement.querySelector('nav')!;
  }

  private readPath(): string {
    return this.router.url.split(/[?#]/)[0];
  }
}
