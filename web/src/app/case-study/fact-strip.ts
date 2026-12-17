import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CaseStudyFacts } from '../content/case-studies';

/** Employer, role, dates and team, one per line; lines after the first start with "·" (spec §3.4). */
@Component({
  selector: 'app-fact-strip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="facts">
      <span>{{ facts().employer }}</span>
      <span>{{ facts().role }}</span>
      <span>{{ facts().dates }}</span>
      <span>{{ facts().team }}</span>
    </p>
  `,
  styles: `
    .facts {
      display: flex;
      flex-direction: column;
      gap: 0.1rem;
      margin: 0 0 0.9rem;
      color: var(--muted);
      font-size: 0.88rem;
    }

    span + span::before {
      content: '· ';
    }
  `,
})
export class FactStrip {
  readonly facts = input.required<CaseStudyFacts>();
}
