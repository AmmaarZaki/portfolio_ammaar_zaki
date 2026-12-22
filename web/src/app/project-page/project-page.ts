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
import { DiagramFigure } from '../case-study/diagrams/diagram-figure/diagram-figure';
import { getProjectPage, projectPageNeighbours } from '../content/project-pages';
import { PROJECT_LABELS, ProjectPageSlug, getProjectWithPage } from '../content/projects';
import { splitInlineCode } from '../shared/article-page';
import { GithubLink } from '../shared/github-link/github-link';
import { PageMeta } from '../shared/page-meta';
import { Pager } from '../shared/pager/pager';
import { BackNavigation } from '../shell/back-navigation';

/**
 * Lazy-loaded; the route's canMatch guard has already checked the slug. Laid out like a Case
 * Study page, but with no fact strip. The header links the repo and, when there is one, the Live
 * Demo. The pager walks the Project Pages in card order.
 */
@Component({
  selector: 'app-project-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DiagramFigure, GithubLink, Pager],
  templateUrl: './project-page.html',
  styleUrls: ['../shared/article-page.css', './project-page.css'],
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
