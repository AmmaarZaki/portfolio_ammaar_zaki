import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ABOUT } from '../../content/site';
import { HomeSection } from '../home-section/home-section';

@Component({
  selector: 'app-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSection],
  template: `
    <app-home-section headingId="about" [heading]="about.heading">
      @for (paragraph of about.paragraphs; track $index) {
        <p>{{ paragraph }}</p>
      }
      <p class="muted">{{ about.closing }}</p>
    </app-home-section>
  `,
})
export class About {
  protected readonly about = ABOUT;
}
