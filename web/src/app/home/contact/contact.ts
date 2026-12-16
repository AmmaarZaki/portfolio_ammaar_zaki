import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CONTACT } from '../../content/contact';
import { HomeSection } from '../home-section/home-section';
import { ContactForm } from './contact-form';

@Component({
  selector: 'app-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSection, ContactForm],
  template: `
    <app-home-section headingId="contact" [heading]="contact.heading">
      <p class="intro">
        {{ contact.introBefore
        }}<a [href]="contact.introLink.url" target="_blank" rel="noopener">{{
          contact.introLink.label
        }}</a
        >{{ contact.introAfter }}
      </p>
      <!--
        Reactive Forms is ~40 kB, too much for the initial bundle (300 kB budget): the form loads once the
        page is idle. The placeholder holds its height, so nothing shifts when it arrives.
      -->
      @defer (on idle) {
        <app-contact-form />
      } @placeholder {
        <div class="form-placeholder"></div>
      }
      <p class="muted privacy">{{ contact.privacy }}</p>
    </app-home-section>
  `,
  styles: `
    /* A link inside a sentence needs more than colour to stand out (axe link-in-text-block). */
    .intro a {
      text-decoration: underline;
      text-underline-offset: 2px;
    }

    .form-placeholder {
      min-height: 507px;
      margin: 1.5rem 0;
    }

    .privacy {
      font-size: 0.85rem;
    }
  `,
})
export class Contact {
  protected readonly contact = CONTACT;
}
