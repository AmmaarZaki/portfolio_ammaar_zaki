import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';
import { CaseStudySlug } from '../../content/case-studies';
import { ProjectPageSlug } from '../../content/projects';
import { ApprovalPortalDiagram } from './approval-portal-diagram';
import { CourseBuilderDiagram } from './course-builder-diagram';
import { PortfolioDiagram } from './portfolio-diagram';
import { SafetyDiagram } from './safety-diagram';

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
  imports: [CourseBuilderDiagram, ApprovalPortalDiagram, SafetyDiagram, PortfolioDiagram],
  template: `
    <figure>
      <svg class="markers" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <marker
            id="diagram-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0 0 L10 5 L0 10 z" />
          </marker>
        </defs>
      </svg>
      @switch (slug()) {
        @case ('course-builder') {
          <app-course-builder-diagram />
        }
        @case ('approval-portal') {
          <app-approval-portal-diagram />
        }
        @case ('safety') {
          <app-safety-diagram />
        }
        @case ('portfolio') {
          <app-portfolio-diagram />
        }
      }
      <figcaption class="visually-hidden" [id]="altId">{{ alt() }}</figcaption>
    </figure>
  `,
  styles: `
    app-diagram-figure {
      display: block;
    }

    app-diagram-figure figure {
      container: diagram / inline-size;
      margin: 0.5rem 0 1rem;
      padding: 1rem;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: var(--surface);
    }

    /* The diagram components' host elements. */
    app-diagram-figure figure > :not(svg, figcaption) {
      display: block;
    }

    app-diagram-figure .markers {
      position: absolute;
    }

    app-diagram-figure marker path {
      fill: var(--muted);
    }

    /* Both drawings: shown at most at their natural width, never scaled up. */
    app-diagram-figure svg[role='img'] {
      display: block;
      width: 100%;
      height: auto;
      margin: 0 auto;
    }

    app-diagram-figure svg.wide {
      max-width: 600px;
    }

    app-diagram-figure svg.narrow {
      display: none;
      max-width: 330px;
    }

    @container diagram (max-width: 520px) {
      app-diagram-figure svg.wide {
        display: none;
      }

      app-diagram-figure svg.narrow {
        display: block;
      }
    }

    app-diagram-figure rect {
      fill: var(--bg);
      stroke: var(--line);
    }

    app-diagram-figure svg text {
      fill: var(--text);
      font:
        14px 'Segoe UI',
        system-ui,
        -apple-system,
        sans-serif;
      text-anchor: middle;
    }

    app-diagram-figure svg.narrow text {
      font-size: 13px;
    }

    app-diagram-figure svg text.sub,
    app-diagram-figure svg text.edge-label {
      fill: var(--muted);
      font-size: 12px;
    }

    app-diagram-figure svg.narrow text.sub,
    app-diagram-figure svg.narrow text.edge-label {
      font-size: 11px;
    }

    app-diagram-figure svg text.edge-label {
      font-style: italic;
      text-anchor: end;
    }

    /* A label to the right of a vertical edge. */
    app-diagram-figure svg text.edge-label.start {
      text-anchor: start;
    }

    app-diagram-figure svg[role='img'] path {
      fill: none;
      stroke: var(--muted);
      stroke-width: 1.5;
    }

    app-diagram-figure svg[role='img'] path.arrow {
      marker-end: url(#diagram-arrow);
    }
  `,
})
export class DiagramFigure {
  readonly slug = input.required<DiagramSlug>();
  readonly alt = input.required<string>();
  protected readonly altId = DIAGRAM_ALT_ID;
}
