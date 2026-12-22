import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CONTACT } from '../../content/contact';
import { HomeSection } from '../home-section/home-section';
import { ContactForm } from './contact-form/contact-form';

@Component({
  selector: 'app-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeSection, ContactForm],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact {
  protected readonly contact = CONTACT;
}
