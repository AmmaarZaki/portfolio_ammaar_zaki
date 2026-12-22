import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CaseStudyFacts } from '../../content/case-studies';

/** Employer, role, dates and team, one per line; lines after the first start with "·" (spec §3.4). */
@Component({
  selector: 'app-fact-strip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fact-strip.html',
  styleUrl: './fact-strip.css',
})
export class FactStrip {
  readonly facts = input.required<CaseStudyFacts>();
}
