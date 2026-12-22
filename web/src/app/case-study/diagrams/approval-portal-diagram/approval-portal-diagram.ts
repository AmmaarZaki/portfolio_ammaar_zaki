import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Angular → .NET 9 API → SQL Server | APIM → MongoDB | Service Bus → Functions → Email. */
@Component({
  selector: 'app-approval-portal-diagram',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './approval-portal-diagram.html',
})
export class ApprovalPortalDiagram {}
