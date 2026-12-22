import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SKILL_GROUPS, SKILLS_HEADING } from '../../content/skills';
import { HomeSection } from '../home-section/home-section';

@Component({
  selector: 'app-skills',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSection],
  templateUrl: './skills.html',
  styleUrl: './skills.css',
})
export class Skills {
  protected readonly heading = SKILLS_HEADING;
  protected readonly groups = SKILL_GROUPS;
}
