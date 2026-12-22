import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Request lane (left): Visitor → Azure DNS → Static Web Apps → Container Apps → ACS Email → inbox.
 * Deploy lane (right): GitHub Actions → Static Web Apps, and GitHub Actions → GHCR → Container Apps.
 */
@Component({
  selector: 'app-portfolio-diagram',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-diagram.html',
})
export class PortfolioDiagram {}
