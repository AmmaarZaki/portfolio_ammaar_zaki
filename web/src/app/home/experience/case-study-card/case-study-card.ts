import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CASE_STUDY_LABELS, CaseStudySummary } from '../../../content/case-studies';

/**
 * The whole card is one link (spec §3.4): its name is the title and its description the summary
 * and meta line, so a screen reader doesn't read the whole card out as the link name.
 * The `<a>` wraps only the title, so its name matches the visible text inside it (WCAG 2.5.3,
 * axe label-content-name-mismatch); its ::after overlay stretches the click area over the card.
 */
@Component({
  selector: 'app-case-study-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './case-study-card.html',
  styleUrl: './case-study-card.css',
})
export class CaseStudyCard {
  readonly caseStudy = input.required<CaseStudySummary>();

  protected readonly labels = CASE_STUDY_LABELS;
  protected readonly ids = computed(() => {
    const base = `card-${this.caseStudy().slug}`;
    return { title: `${base}-title`, summary: `${base}-summary`, meta: `${base}-meta` };
  });
  protected readonly meta = computed(() =>
    [...this.caseStudy().cardChips, CASE_STUDY_LABELS.read].join(' · '),
  );
}
