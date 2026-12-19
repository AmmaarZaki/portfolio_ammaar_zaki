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
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { DiagramFigure } from '../case-study/diagrams/diagram-figure';
import { getProjectPage } from '../content/project-pages';
import { PROJECT_LABELS, ProjectPageSlug } from '../content/projects';
import { ARTICLE_PAGE_STYLES, splitInlineCode } from '../shared/article-page';
import { GithubLink } from '../shared/github-link';
import { PageMeta } from '../shared/page-meta';

/**
 * Lazy-loaded; the route's canMatch guard has already checked the slug. Laid out like a Case
 * Study page, but with no fact strip and no pager, and a GitHub button in the header.
 */
@Component({
  selector: 'app-project-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DiagramFigure, GithubLink],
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
        <div class="actions">
          <app-github-link [link]="pp.code" />
        </div>
      </header>
      @for (section of sections(); track section.heading) {
        <h2>{{ section.heading }}</h2>
        @if (section.diagram) {
          <div class="diagram-slot" data-diagram>
            <app-diagram-figure [slug]="pp.slug" [alt]="pp.diagramAlt" />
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
      }
    </article>
  `,
  styles: [
    ARTICLE_PAGE_STYLES,
    `
      .actions {
        margin-top: 1rem;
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
  protected readonly sections = computed(() =>
    this.projectPage().sections.map((section) => ({
      ...section,
      paragraphs: section.paragraphs.map(splitInlineCode),
    })),
  );

  constructor() {
    // Opening a Project Page focuses its <h1>, as opening a Case Study does. Browser only.
    const injector = inject(Injector);
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    this.paramMap
      .pipe(takeUntilDestroyed())
      .subscribe(() =>
        afterNextRender(() => host.querySelector<HTMLElement>('h1')?.focus(), { injector }),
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
