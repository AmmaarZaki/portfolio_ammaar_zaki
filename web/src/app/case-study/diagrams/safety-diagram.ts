import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Angular frontend → Controllers → Services → Repositories → SQL Server. */
@Component({
  selector: 'app-safety-diagram',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg class="wide" viewBox="0 0 600 392" role="img" aria-labelledby="diagram-alt">
      <rect x="190" y="0" width="220" height="46" rx="8" />
      <text x="300" y="28">Angular frontend</text>
      <path class="arrow" d="M300 46 V74" />
      <rect x="190" y="76" width="220" height="58" rx="8" />
      <text x="300" y="101">Controllers</text>
      <text class="sub" x="300" y="121">HTTP</text>
      <path class="arrow" d="M300 134 V162" />
      <rect x="190" y="164" width="220" height="58" rx="8" />
      <text x="300" y="189">Services</text>
      <text class="sub" x="300" y="209">business rules</text>
      <path class="arrow" d="M300 222 V250" />
      <rect x="190" y="252" width="220" height="58" rx="8" />
      <text x="300" y="277">Repositories</text>
      <text class="sub" x="300" y="297">data access</text>
      <path class="arrow" d="M300 310 V338" />
      <rect x="190" y="340" width="220" height="46" rx="8" />
      <text x="300" y="368">SQL Server</text>
    </svg>
    <svg class="narrow" viewBox="0 0 330 346" role="img" aria-labelledby="diagram-alt">
      <rect x="75" y="0" width="180" height="40" rx="8" />
      <text x="165" y="25">Angular frontend</text>
      <path class="arrow" d="M165 40 V64" />
      <rect x="75" y="66" width="180" height="52" rx="8" />
      <text x="165" y="87">Controllers</text>
      <text class="sub" x="165" y="106">HTTP</text>
      <path class="arrow" d="M165 118 V142" />
      <rect x="75" y="144" width="180" height="52" rx="8" />
      <text x="165" y="165">Services</text>
      <text class="sub" x="165" y="184">business rules</text>
      <path class="arrow" d="M165 196 V220" />
      <rect x="75" y="222" width="180" height="52" rx="8" />
      <text x="165" y="243">Repositories</text>
      <text class="sub" x="165" y="262">data access</text>
      <path class="arrow" d="M165 274 V298" />
      <rect x="75" y="300" width="180" height="40" rx="8" />
      <text x="165" y="325">SQL Server</text>
    </svg>
  `,
})
export class SafetyDiagram {}
