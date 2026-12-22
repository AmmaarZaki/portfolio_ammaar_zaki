import { ChangeDetectionStrategy, Component } from '@angular/core';
import { getCaseStudySummary } from '../../content/case-studies';
import { EMPLOYERS, EXPERIENCE_HEADING } from '../../content/experience';
import { HomeSection } from '../home-section/home-section';
import { CaseStudyCard } from './case-study-card/case-study-card';
import { RoleEntry } from './role-entry/role-entry';

@Component({
  selector: 'app-experience',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CaseStudyCard, HomeSection, RoleEntry],
  templateUrl: './experience.html',
  styleUrl: './experience.css',
})
export class Experience {
  protected readonly heading = EXPERIENCE_HEADING;
  protected readonly employers = EMPLOYERS;
  protected readonly caseStudy = getCaseStudySummary;
}
