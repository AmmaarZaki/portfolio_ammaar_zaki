import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { HOME_META } from '../content/site';
import { PageMeta } from '../shared/page-meta';
import { About } from './about/about';
import { Contact } from './contact/contact';
import { Education } from './education/education';
import { Experience } from './experience/experience';
import { Hero } from './hero/hero';
import { Projects } from './projects/projects';
import { Skills } from './skills/skills';

@Component({
  selector: 'app-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Hero, About, Experience, Projects, Skills, Education, Contact],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
})
export class HomePage {
  constructor() {
    // Link-preview tags and canonical, written into the prerendered HTML (spec §3.6).
    const pageMeta = inject(PageMeta);
    pageMeta.set({ path: '/', ...HOME_META });
    inject(DestroyRef).onDestroy(() => pageMeta.clear());
  }
}
