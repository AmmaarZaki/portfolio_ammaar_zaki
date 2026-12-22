import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * One home-page section. The `<h2>` carries the id the dock and "Get in touch" use,
 * and `tabindex="-1"` so script can move focus to it.
 */
@Component({
  selector: 'app-home-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home-section.html',
  styleUrl: './home-section.css',
})
export class HomeSection {
  readonly headingId = input.required<string>();
  readonly heading = input.required<string>();
}
