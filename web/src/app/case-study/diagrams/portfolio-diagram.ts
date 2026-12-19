import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Request lane (left): Visitor → Azure DNS → Static Web Apps → Container Apps → ACS Email → inbox.
 * Deploy lane (right): GitHub Actions → Static Web Apps, and GitHub Actions → GHCR → Container Apps.
 */
@Component({
  selector: 'app-portfolio-diagram',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg class="wide" viewBox="0 0 600 490" role="img" aria-labelledby="diagram-alt">
      <rect x="20" y="24" width="220" height="50" rx="8" />
      <text x="130" y="54">Visitor</text>
      <path class="arrow" d="M130 74 V104" />
      <rect x="20" y="106" width="220" height="50" rx="8" />
      <text x="130" y="136">Azure DNS</text>
      <path class="arrow" d="M130 156 V186" />
      <rect x="20" y="188" width="220" height="50" rx="8" />
      <text x="130" y="209">Static Web Apps</text>
      <text class="sub" x="130" y="226">prerendered Angular 21</text>
      <path class="arrow" d="M130 238 V268" />
      <text class="edge-label start" x="140" y="257">contact form, cross-origin</text>
      <rect x="20" y="270" width="220" height="50" rx="8" />
      <text x="130" y="291">Container Apps</text>
      <text class="sub" x="130" y="308">.NET 10 API in Docker</text>
      <path class="arrow" d="M130 320 V350" />
      <text class="edge-label start" x="140" y="339">managed identity</text>
      <rect x="20" y="352" width="220" height="50" rx="8" />
      <text x="130" y="373">ACS Email</text>
      <text class="sub" x="130" y="390">Azure Communication Services</text>
      <path class="arrow" d="M130 402 V432" />
      <rect x="20" y="434" width="220" height="50" rx="8" />
      <text x="130" y="464">My inbox</text>

      <rect x="380" y="188" width="200" height="50" rx="8" />
      <text x="480" y="218">GitHub Actions</text>
      <path class="arrow" d="M380 213 H242" />
      <text class="edge-label" x="372" y="205">site build</text>
      <path class="arrow" d="M480 238 V268" />
      <text class="edge-label start" x="490" y="257">image</text>
      <rect x="380" y="270" width="200" height="50" rx="8" />
      <text x="480" y="291">GHCR</text>
      <text class="sub" x="480" y="308">GitHub container registry</text>
      <path class="arrow" d="M380 295 H242" />
      <text class="edge-label" x="372" y="287">image, OIDC sign-in</text>
    </svg>
    <svg class="narrow" viewBox="0 0 330 440" role="img" aria-labelledby="diagram-alt">
      <rect x="5" y="0" width="150" height="46" rx="8" />
      <text x="80" y="28">Visitor</text>
      <path class="arrow" d="M80 46 V74" />
      <rect x="5" y="76" width="150" height="46" rx="8" />
      <text x="80" y="104">Azure DNS</text>
      <path class="arrow" d="M80 122 V150" />
      <rect x="5" y="152" width="150" height="46" rx="8" />
      <text x="80" y="171">Static Web Apps</text>
      <text class="sub" x="80" y="187">prerendered Angular</text>
      <path class="arrow" d="M80 198 V234" />
      <text class="edge-label start" x="88" y="213">contact form,</text>
      <text class="edge-label start" x="88" y="226">cross-origin</text>
      <rect x="5" y="236" width="150" height="46" rx="8" />
      <text x="80" y="255">Container Apps</text>
      <text class="sub" x="80" y="271">.NET 10 API</text>
      <path class="arrow" d="M80 282 V310" />
      <text class="edge-label start" x="88" y="300">managed identity</text>
      <rect x="5" y="312" width="150" height="46" rx="8" />
      <text x="80" y="340">ACS Email</text>
      <path class="arrow" d="M80 358 V386" />
      <rect x="5" y="388" width="150" height="46" rx="8" />
      <text x="80" y="416">My inbox</text>

      <rect x="235" y="152" width="90" height="46" rx="8" />
      <text x="280" y="171">GitHub</text>
      <text x="280" y="187">Actions</text>
      <path class="arrow" d="M235 175 H157" />
      <text class="edge-label" x="229" y="168">site build</text>
      <path class="arrow" d="M280 198 V234" />
      <text class="edge-label" x="272" y="219">image</text>
      <rect x="235" y="236" width="90" height="46" rx="8" />
      <text x="280" y="264">GHCR</text>
      <path class="arrow" d="M235 262 H157" />
      <text class="edge-label" x="229" y="240">image,</text>
      <text class="edge-label" x="229" y="252">OIDC sign-in</text>
    </svg>
  `,
})
export class PortfolioDiagram {}
