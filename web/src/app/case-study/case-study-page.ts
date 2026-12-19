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
import { CASE_STUDY_LABELS, CaseStudySlug, nextCaseStudy } from '../content/case-studies';
import { CASE_STUDY_SECTION_HEADINGS, getCaseStudy } from '../content/case-study-bodies';
import { ARTICLE_PAGE_STYLES, splitInlineCode } from '../shared/article-page';
import { PageMeta } from '../shared/page-meta';
import { BackNavigation } from '../shell/back-navigation';
import { DiagramFigure } from './diagrams/diagram-figure';
import { FactStrip } from './fact-strip';

/** Lazy-loaded; the route's canMatch guard has already checked the slug (spec §3.1, §3.4). */
@Component({
  selector: 'app-case-study-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FactStrip, RouterLink, DiagramFigure],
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
    @let next = nextCaseStudy();
    @let back = backNavigation.bottom();
    <nav class="pager" [attr.aria-label]="labels.pager">
      <a class="back" [href]="back.href" (click)="backNavigation.follow(back, $event)">{{
        back.label
      }}</a>
      <a class="next" [routerLink]="['/case-studies', next.slug]">{{ labels.next(next.title) }}</a>
    </nav>
  `,
  styles: [
    ARTICLE_PAGE_STYLES,
    `
      .pager {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 1rem;
        margin-top: 3rem;
        padding-top: 1.5rem;
        border-top: 1px solid var(--line);
      }

      .back,
      .next {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        font-size: 0.92rem;
        font-weight: 600;
      }
    `,
  ],
})
export class CaseStudyPage {
  private readonly paramMap = inject(ActivatedRoute).paramMap;
  private readonly slug = toSignal(
    this.paramMap.pipe(map((params) => params.get('slug') as CaseStudySlug)),
    { requireSync: true },
  );

  protected readonly caseStudy = computed(() => getCaseStudy(this.slug()));
  protected readonly nextCaseStudy = computed(() => nextCaseStudy(this.slug()));
  protected readonly labels = CASE_STUDY_LABELS;
  protected readonly backNavigation = inject(BackNavigation);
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
    // Opening a Case Study, or moving to the next one, focuses its <h1> (spec §3.4). Back or
    // Forward from another Case Study lands at the pager instead, so focus the link to the Case
    // Study just left, without moving the restored scroll. Browser only.
    // A subscription and a DOM query rather than effect() and viewChild(), which would pull more
    // of Angular core into the initial bundle.
    const injector = inject(Injector);
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    this.paramMap.pipe(takeUntilDestroyed()).subscribe(() =>
      afterNextRender(
        () => {
          const leftSlug = this.backNavigation.historyReturnFrom();
          const pagerLink = leftSlug
            ? host.querySelector<HTMLElement>(`.pager a[href="/case-studies/${leftSlug}"]`)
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
