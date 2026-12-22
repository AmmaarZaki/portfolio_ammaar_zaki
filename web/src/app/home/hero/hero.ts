import { DOCUMENT, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HERO } from '../../content/site';
import { scrollToHeading } from '../../shared/scroll-to-heading';

@Component({
  selector: 'app-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgOptimizedImage],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero {
  private readonly document = inject(DOCUMENT);
  protected readonly hero = HERO;

  /** "Get in touch" goes to the Contact heading, not the Name field (spec §3.4). */
  protected goToContact(event: Event): void {
    if (scrollToHeading(this.document, 'contact')) event.preventDefault();
  }
}
