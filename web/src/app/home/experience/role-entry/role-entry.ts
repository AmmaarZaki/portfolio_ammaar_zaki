import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Role } from '../../../content/experience';

@Component({
  selector: 'app-role-entry',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './role-entry.html',
  styleUrl: './role-entry.css',
})
export class RoleEntry {
  readonly role = input.required<Role>();
}
