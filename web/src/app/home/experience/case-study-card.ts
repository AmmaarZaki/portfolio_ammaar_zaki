import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CASE_STUDY_LABELS, CaseStudySummary } from '../../content/case-studies';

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
  template: `
    <span class="label">{{ labels.card }}</span>
    <a
      class="card-title"
      [routerLink]="['/case-studies', caseStudy().slug]"
      [attr.aria-labelledby]="ids().title"
      [attr.aria-describedby]="ids().summary + ' ' + ids().meta"
      ><strong [id]="ids().title">{{ caseStudy().title }}</strong></a
    >
    <span class="summary" [id]="ids().summary">{{ caseStudy().summary }}</span>
    <span class="meta" [id]="ids().meta">{{ meta() }}</span>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      margin-top: 1rem;
      padding: 1rem 1.25rem;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: var(--surface);
      color: var(--text);
    }

    :host(:hover) {
      border-color: var(--accent);
    }

    @media (prefers-reduced-motion: no-preference) {
      :host {
        transition: border-color 0.15s;
      }
    }

    .card-title {
      color: var(--text);
    }

    .card-title::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 12px;
    }

    .card-title:hover {
      text-decoration: none;
    }

    /* The focus ring goes round the whole card, not just the title. */
    .card-title:focus-visible {
      outline: none;
    }

    .card-title:focus-visible::after {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    .label,
    .card-title,
    .summary,
    .meta {
      display: block;
    }

    .label {
      color: var(--accent);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.15em;
      text-transform: uppercase;
    }

    .summary {
      margin: 0.25rem 0;
    }

    .meta {
      color: var(--muted);
      font-size: 0.85rem;
    }
  `,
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
