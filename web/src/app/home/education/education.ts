import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EDUCATION_HEADING, QUALIFICATIONS } from '../../content/education';
import { HomeSection } from '../home-section/home-section';

@Component({
  selector: 'app-education',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSection],
  template: `
    <app-home-section headingId="education" [heading]="heading">
      <div class="list">
        @for (qualification of qualifications; track qualification.title) {
          <div>
            <h3>{{ qualification.title }}</h3>
            <p class="muted">{{ qualification.details }}</p>
          </div>
        }
      </div>
    </app-home-section>
  `,
  styles: `
    .list {
      display: grid;
      gap: 1.5rem;
    }

    h3 {
      margin: 0;
      font-size: 1.1rem;
    }

    p {
      margin: 0;
    }
  `,
})
export class Education {
  protected readonly heading = EDUCATION_HEADING;
  protected readonly qualifications = QUALIFICATIONS;
}
