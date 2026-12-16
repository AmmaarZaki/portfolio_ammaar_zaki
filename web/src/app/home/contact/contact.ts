import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CONTACT } from '../../content/contact';
import { HomeSection } from '../home-section/home-section';

/** The contact form itself arrives with the Contact form ticket, between the intro and the privacy line. */
@Component({
  selector: 'app-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSection],
  template: `
    <app-home-section headingId="contact" [heading]="contact.heading">
      <p class="intro">
        {{ contact.introBefore
        }}<a [href]="contact.introLink.url" target="_blank" rel="noopener">{{
          contact.introLink.label
        }}</a
        >{{ contact.introAfter }}
      </p>
      <p class="muted privacy">{{ contact.privacy }}</p>
    </app-home-section>
  `,
  styles: `
    /* A link inside a sentence needs more than colour to stand out (axe link-in-text-block). */
    .intro a {
      text-decoration: underline;
      text-underline-offset: 2px;
    }

    .privacy {
      font-size: 0.85rem;
    }
  `,
})
export class Contact {
  protected readonly contact = CONTACT;
}
