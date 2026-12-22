import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Course → Lab → Lab guide → Lab guide pages, and Lab → Quiz. Permissions aren't drawn. */
@Component({
  selector: 'app-course-builder-diagram',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './course-builder-diagram.html',
})
export class CourseBuilderDiagram {}
