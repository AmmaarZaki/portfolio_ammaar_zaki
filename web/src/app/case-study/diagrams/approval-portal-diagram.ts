import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Angular → .NET 9 API → SQL Server | APIM → MongoDB | Service Bus → Functions → Email. */
@Component({
  selector: 'app-approval-portal-diagram',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg class="wide" viewBox="0 0 600 416" role="img" aria-labelledby="diagram-alt">
      <rect x="200" y="0" width="200" height="46" rx="8" />
      <text x="300" y="28">Angular 16 frontend</text>
      <path class="arrow" d="M300 46 V74" />
      <rect x="200" y="76" width="200" height="46" rx="8" />
      <text x="300" y="104">.NET 9 API</text>
      <path d="M300 122 V150 M100 150 H500" />
      <path class="arrow" d="M100 150 V198" />
      <path class="arrow" d="M300 150 V198" />
      <path class="arrow" d="M500 150 V198" />
      <text class="edge-label" x="492" y="180">document edited or approved</text>
      <rect x="15" y="200" width="170" height="50" rx="8" />
      <text x="100" y="230">SQL Server</text>
      <rect x="215" y="200" width="170" height="50" rx="8" />
      <text x="300" y="230">Azure API Management</text>
      <rect x="415" y="200" width="170" height="50" rx="8" />
      <text x="500" y="230">Azure Service Bus</text>
      <path class="arrow" d="M300 250 V278" />
      <path class="arrow" d="M500 250 V278" />
      <rect x="215" y="280" width="170" height="50" rx="8" />
      <text x="300" y="310">MongoDB microservice</text>
      <rect x="415" y="280" width="170" height="50" rx="8" />
      <text x="500" y="310">Azure Functions</text>
      <path class="arrow" d="M500 330 V358" />
      <rect x="415" y="360" width="170" height="50" rx="8" />
      <text x="500" y="390">Email to stakeholders</text>
    </svg>
    <svg class="narrow" viewBox="0 0 330 382" role="img" aria-labelledby="diagram-alt">
      <rect x="65" y="0" width="200" height="40" rx="8" />
      <text x="165" y="25">Angular 16 frontend</text>
      <path class="arrow" d="M165 40 V64" />
      <rect x="65" y="66" width="200" height="40" rx="8" />
      <text x="165" y="91">.NET 9 API</text>
      <path d="M165 106 V126 M55 126 H275" />
      <path class="arrow" d="M55 126 V168" />
      <path class="arrow" d="M165 126 V168" />
      <path class="arrow" d="M275 126 V168" />
      <text class="edge-label" x="269" y="145">document edited</text>
      <text class="edge-label" x="269" y="158">or approved</text>
      <rect x="5" y="170" width="100" height="48" rx="8" />
      <text x="55" y="199">SQL Server</text>
      <rect x="115" y="170" width="100" height="48" rx="8" />
      <text x="165" y="190">Azure API</text>
      <text x="165" y="207">Management</text>
      <rect x="225" y="170" width="100" height="48" rx="8" />
      <text x="275" y="190">Azure Service</text>
      <text x="275" y="207">Bus</text>
      <path class="arrow" d="M165 218 V246" />
      <path class="arrow" d="M275 218 V246" />
      <rect x="115" y="248" width="100" height="48" rx="8" />
      <text x="165" y="268">MongoDB</text>
      <text x="165" y="285">microservice</text>
      <rect x="225" y="248" width="100" height="48" rx="8" />
      <text x="275" y="277">Azure Functions</text>
      <path class="arrow" d="M275 296 V324" />
      <rect x="225" y="326" width="100" height="48" rx="8" />
      <text x="275" y="346">Email to</text>
      <text x="275" y="363">stakeholders</text>
    </svg>
  `,
})
export class ApprovalPortalDiagram {}
