import { ChangeDetectionStrategy, Component } from '@angular/core';
import { getCaseStudySummary } from '../../content/case-studies';
import { EMPLOYERS, EXPERIENCE_HEADING } from '../../content/experience';
import { HomeSection } from '../home-section/home-section';
import { CaseStudyCard } from './case-study-card';
import { RoleEntry } from './role-entry';

@Component({
  selector: 'app-experience',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CaseStudyCard, HomeSection, RoleEntry],
  template: `
    <app-home-section headingId="experience" [heading]="heading">
      @for (employer of employers; track employer.name) {
        <div class="employer">
          <div class="employer-head">
            <h3>{{ employer.name }}</h3>
            <span class="muted">{{ employer.location }}</span>
          </div>
          @for (role of employer.roles; track role.title) {
            <app-role-entry [role]="role">
              @if (role.caseStudy; as slug) {
                <app-case-study-card [caseStudy]="caseStudy(slug)" />
              }
            </app-role-entry>
          }
        </div>
      }
    </app-home-section>
  `,
  styles: `
    .employer {
      margin-bottom: 3rem;
    }

    .employer:last-child {
      margin-bottom: 0;
    }

    .employer-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: baseline;
      gap: 0 1rem;
    }

    h3 {
      margin: 0;
      font-size: 1.1rem;
    }
  `,
})
export class Experience {
  protected readonly heading = EXPERIENCE_HEADING;
  protected readonly employers = EMPLOYERS;
  protected readonly caseStudy = getCaseStudySummary;
}
