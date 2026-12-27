import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';
import { CaseStudySlug } from '../../../content/case-studies';
import { ProjectPageSlug } from '../../../content/projects';
import { ApprovalPortalDiagram } from '../approval-portal-diagram/approval-portal-diagram';
import { CourseBuilderDiagram } from '../course-builder-diagram/course-builder-diagram';
import { PortfolioDiagram } from '../portfolio-diagram/portfolio-diagram';
import { SafetyDiagram } from '../safety-diagram/safety-diagram';
import { WhoOrderWhatDiagram } from '../whoorderwhat-diagram/whoorderwhat-diagram';

/** The page a diagram belongs to: a Case Study or a Project Page. */
export type DiagramSlug = CaseStudySlug | ProjectPageSlug;

/** The figcaption's id. A Case Study page or Project Page holds one diagram, so one fixed id is enough. */
export const DIAGRAM_ALT_ID = 'diagram-alt';

/**
 * The frame every Case Study diagram sits in (spec §3.4 "Diagrams"): the `<figure>`, the container
 * query that swaps the wide drawing for the narrow one at ≤ 520 px, the visually hidden alt text,
 * and the arrowhead marker both drawings use. It picks the Case Study's diagram component, which
 * holds only its two `<svg>`s, classed `wide` and `narrow`, both `role="img"` with
 * `aria-labelledby` set to DIAGRAM_ALT_ID.
 *
 * Not encapsulated, so the rules reach the diagram components' drawings; every rule is scoped to this
 * element, and the styles load with the lazy Case Study chunk only.
 */
@Component({
  selector: 'app-diagram-figure',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    CourseBuilderDiagram,
    ApprovalPortalDiagram,
    SafetyDiagram,
    PortfolioDiagram,
    WhoOrderWhatDiagram,
  ],
  templateUrl: './diagram-figure.html',
  styleUrl: './diagram-figure.css',
})
export class DiagramFigure {
  readonly slug = input.required<DiagramSlug>();
  readonly alt = input.required<string>();
  protected readonly altId = DIAGRAM_ALT_ID;
}
