import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ABOUT } from '../../content/site';
import { HomeSection } from '../home-section/home-section';

@Component({
  selector: 'app-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSection],
  templateUrl: './about.html',
})
export class About {
  protected readonly about = ABOUT;
}
