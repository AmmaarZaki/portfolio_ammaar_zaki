import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Visitor → Container Apps (Angular and the API in one container) → Neon, OpenRouter and Turnstile.
 * GitHub Actions deploys the image to Container Apps from the right.
 */
@Component({
  selector: 'app-whoorderwhat-diagram',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './whoorderwhat-diagram.html',
})
export class WhoOrderWhatDiagram {}
