import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EDUCATION_HEADING, QUALIFICATIONS } from '../../content/education';
import { HomeSection } from '../home-section/home-section';

@Component({
  selector: 'app-education',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSection],
  templateUrl: './education.html',
  styleUrl: './education.css',
})
export class Education {
  protected readonly heading = EDUCATION_HEADING;
  protected readonly qualifications = QUALIFICATIONS;
}
