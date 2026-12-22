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
import { CASE_STUDY_LABELS, CaseStudySlug } from '../content/case-studies';
import {
  CASE_STUDY_SECTION_HEADINGS,
  caseStudyNeighbours,
  getCaseStudy,
} from '../content/case-study-bodies';
import { ARTICLE_PAGE_STYLES, splitInlineCode } from '../shared/article-page';
import { PageMeta } from '../shared/page-meta';
import { Pager } from '../shared/pager';
import { BackNavigation } from '../shell/back-navigation';
import { DiagramFigure } from './diagrams/diagram-figure';
import { FactStrip } from './fact-strip';

/** Lazy-loaded; the route's canMatch guard has already checked the slug (spec §3.1, §3.4). */
@Component({
  selector: 'app-case-study-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FactStrip, DiagramFigure, Pager],
  template: `
    @let cs = caseStudy();
    <article>
      <header class="head">
        <h1 id="main-heading" tabindex="-1">{{ cs.title }}</h1>
        <p class="summary">{{ cs.summary }}</p>
        <app-fact-strip [facts]="cs.facts" />
        <ul class="chips" role="list">
          @for (chip of cs.chips; track chip) {
            <li class="chip">{{ chip }}</li>
          }
        </ul>
      </header>
      @for (section of sections(); track section.key) {
        <h2>{{ section.heading }}</h2>
        @if (section.key === 'architecture') {
          <div class="diagram-slot" data-diagram>
            <app-diagram-figure [slug]="cs.slug" [alt]="cs.diagramAlt" />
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
    @let around = neighbours();
    <app-pager name="Case Studies" [previous]="around.previous" [next]="around.next" />
  `,
  styles: ARTICLE_PAGE_STYLES,
})
export class CaseStudyPage {
  private readonly paramMap = inject(ActivatedRoute).paramMap;
  private readonly slug = toSignal(
    this.paramMap.pipe(map((params) => params.get('slug') as CaseStudySlug)),
    { requireSync: true },
  );

  protected readonly caseStudy = computed(() => getCaseStudy(this.slug()));
  protected readonly neighbours = computed(() => caseStudyNeighbours(this.slug()));
  private readonly backNavigation = inject(BackNavigation);
  protected readonly sections = computed(() => {
    const sections = this.caseStudy().sections;
    return CASE_STUDY_SECTION_HEADINGS.flatMap(([key, heading]) => {
      const paragraphs = sections[key];
      return paragraphs?.length
        ? [{ key, heading, paragraphs: paragraphs.map(splitInlineCode) }]
        : [];
    });
  });

  constructor() {
    // Opening a Case Study, or moving to another through the pager, focuses its <h1> (spec
    // §3.4). Back or Forward from another Case Study lands at the pager instead, so focus the link
    // to the Case Study just left, without moving the restored scroll. Browser only.
    // A subscription and a DOM query rather than effect() and viewChild(), which would pull more
    // of Angular core into the initial bundle.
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

    // Link-preview tags and canonical, written into the prerendered HTML (spec §3.6).
    const pageMeta = inject(PageMeta);
    this.paramMap.pipe(takeUntilDestroyed()).subscribe(() => {
      const cs = this.caseStudy();
      pageMeta.set({
        path: `/case-studies/${cs.slug}`,
        title: cs.title + CASE_STUDY_LABELS.titleSuffix,
        description: cs.previewDescription,
      });
    });
    inject(DestroyRef).onDestroy(() => pageMeta.clear());
  }
}
