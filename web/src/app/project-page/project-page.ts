import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { DiagramFigure } from '../case-study/diagrams/diagram-figure';
import {
  PROJECT_PAGER_LABELS,
  getProjectPage,
  projectPageNeighbours,
} from '../content/project-pages';
import { PROJECT_LABELS, ProjectPageSlug, getProjectWithPage } from '../content/projects';
import { ARTICLE_PAGE_STYLES, splitInlineCode } from '../shared/article-page';
import { GithubLink } from '../shared/github-link';
import { PageMeta } from '../shared/page-meta';
import { BackNavigation } from '../shell/back-navigation';

/**
 * Lazy-loaded; the route's canMatch guard has already checked the slug. Laid out like a Case
 * Study page, but with no fact strip. The header links the repo and, when there is one, the Live
 * Demo. The pager walks the Project Pages in card order and stops at both ends; Back is in the top
 * bar only.
 */
@Component({
  selector: 'app-project-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DiagramFigure, GithubLink, RouterLink],
  template: `
    @let pp = projectPage();
    <article>
      <header class="head">
        <h1 id="main-heading" tabindex="-1">{{ pp.title }}</h1>
        <p class="summary">{{ pp.summary }}</p>
        <ul class="chips" role="list">
          @for (chip of pp.chips; track chip) {
            <li class="chip">{{ chip }}</li>
          }
        </ul>
        @let project = owner();
        <div class="actions">
          <app-github-link [link]="project.code" />
          @if (project.demo; as demo) {
            <a class="btn ghost" [href]="demo.url" target="_blank" rel="noopener">{{
              demo.label
            }}</a>
          }
        </div>
        @if (project.demo; as demo) {
          <p class="note">{{ demo.note }}</p>
          @if (pp.demoWarning) {
            <p class="note">{{ pp.demoWarning }}</p>
          }
        }
      </header>
      @for (section of sections(); track section.heading) {
        <h2>{{ section.heading }}</h2>
        @if (section.diagram) {
          <div class="diagram-slot" data-diagram>
            <app-diagram-figure [slug]="pp.slug" [alt]="pp.diagramAlt ?? ''" />
          </div>
        }
        @for (paragraph of section.paragraphs; track $index) {
          <p>
            @for (run of paragraph; track $index) {
              @if ($odd) {
                <code>{{ run }}</code>
              } @else {
                {{ run }}
              }
            }
          </p>
        }
        @if (section.points) {
          <ul class="points">
            @for (point of section.points; track $index) {
              <li>
                <strong>{{ point[0] }}</strong> {{ point[1] }}
              </li>
            }
          </ul>
        }
      }
    </article>
    @let around = neighbours();
    <nav class="pager" [attr.aria-label]="labels.pager">
      @if (around.previous; as previous) {
        <a
          class="previous"
          [routerLink]="['/projects', previous.page]"
          [attr.aria-label]="labels.previousName(previous.name)"
          >{{ labels.previous }}</a
        >
      }
      @if (around.next; as next) {
        <a
          class="next"
          [routerLink]="['/projects', next.page]"
          [attr.aria-label]="labels.nextName(next.name)"
          >{{ labels.next }}</a
        >
      }
    </nav>
  `,
  styles: [
    ARTICLE_PAGE_STYLES,
    `
      .actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        margin-top: 1.25rem;
      }

      .btn {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        padding: 0 1rem;
        border: 1px solid var(--accent);
        border-radius: 8px;
        color: var(--accent);
        font-size: 0.88rem;
        font-weight: 600;
      }

      .btn:hover {
        text-decoration: none;
        opacity: 0.9;
      }

      .note {
        margin: 0.5rem 0 0;
        color: var(--muted);
        font-size: 0.78rem;
      }

      .points {
        margin: 0 0 1rem;
        padding-left: 1.25rem;
      }

      .points li {
        margin-bottom: 0.5rem;
      }

      .pager {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 1rem;
        margin-top: 3rem;
        padding-top: 1.5rem;
        border-top: 1px solid var(--line);
      }

      .previous,
      .next {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        font-size: 0.92rem;
        font-weight: 600;
      }

      /* Next stays on the right when there is no Previous. */
      .next {
        margin-left: auto;
      }
    `,
  ],
})
export class ProjectPage {
  private readonly paramMap = inject(ActivatedRoute).paramMap;
  private readonly slug = toSignal(
    this.paramMap.pipe(map((params) => params.get('slug') as ProjectPageSlug)),
    { requireSync: true },
  );

  protected readonly projectPage = computed(() => getProjectPage(this.slug()));
  protected readonly owner = computed(() => getProjectWithPage(this.slug()));
  protected readonly neighbours = computed(() => projectPageNeighbours(this.slug()));
  protected readonly labels = PROJECT_PAGER_LABELS;
  private readonly backNavigation = inject(BackNavigation);
  protected readonly sections = computed(() =>
    this.projectPage().sections.map((section) => ({
      ...section,
      paragraphs: section.paragraphs.map(splitInlineCode),
    })),
  );

  constructor() {
    // Opening a Project Page, or moving to another through the pager, focuses its <h1>, as a Case
    // Study does. Back or Forward from another Project Page lands at the pager instead, so focus
    // the link to the page just left, without moving the restored scroll. Browser only.
    const injector = inject(Injector);
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    this.paramMap.pipe(takeUntilDestroyed()).subscribe(() =>
      afterNextRender(
        () => {
          const leftPath = this.backNavigation.historyReturnFrom();
          const pagerLink = leftPath
            ? host.querySelector<HTMLElement>(`.pager a[href="${leftPath}"]`)
            : null;
          if (pagerLink) pagerLink.focus({ preventScroll: true });
          else host.querySelector<HTMLElement>('h1')?.focus();
        },
        { injector },
      ),
    );

    // Link-preview tags and canonical, written into the prerendered HTML.
    const pageMeta = inject(PageMeta);
    this.paramMap.pipe(takeUntilDestroyed()).subscribe(() => {
      const pp = this.projectPage();
      pageMeta.set({
        path: `/projects/${pp.slug}`,
        title: pp.title + PROJECT_LABELS.titleSuffix,
        description: pp.previewDescription,
      });
    });
    inject(DestroyRef).onDestroy(() => pageMeta.clear());
  }
}
