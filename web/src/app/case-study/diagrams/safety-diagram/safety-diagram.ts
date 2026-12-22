import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Angular frontend → Controllers → Services → Repositories → SQL Server. */
@Component({
  selector: 'app-safety-diagram',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './safety-diagram.html',
})
export class SafetyDiagram {}
