import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Course → Lab → Lab guide → Lab guide pages, and Lab → Quiz. Permissions aren't drawn. */
@Component({
  selector: 'app-course-builder-diagram',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg class="wide" viewBox="0 0 600 352" role="img" aria-labelledby="diagram-alt">
      <rect x="200" y="0" width="200" height="46" rx="8" />
      <text x="300" y="28">Course</text>
      <path class="arrow" d="M300 46 V74" />
      <rect x="175" y="76" width="250" height="58" rx="8" />
      <text x="300" y="101">Lab</text>
      <text class="sub" x="300" y="121">VM type · CPU · RAM · storage</text>
      <path d="M300 134 V162 M170 162 H430" />
      <path class="arrow" d="M170 162 V210" />
      <path class="arrow" d="M430 162 V210" />
      <rect x="70" y="212" width="200" height="58" rx="8" />
      <text x="170" y="237">Lab guide</text>
      <text class="sub" x="170" y="257">one active at a time</text>
      <rect x="330" y="212" width="200" height="58" rx="8" />
      <text x="430" y="237">Quiz</text>
      <text class="sub" x="430" y="257">one or more</text>
      <path class="arrow" d="M170 270 V298" />
      <rect x="70" y="300" width="200" height="46" rx="8" />
      <text x="170" y="328">Lab guide pages</text>
    </svg>
    <svg class="narrow" viewBox="0 0 330 310" role="img" aria-labelledby="diagram-alt">
      <rect x="90" y="0" width="150" height="40" rx="8" />
      <text x="165" y="25">Course</text>
      <path class="arrow" d="M165 40 V64" />
      <rect x="50" y="66" width="230" height="52" rx="8" />
      <text x="165" y="87">Lab</text>
      <text class="sub" x="165" y="106">VM type · CPU · RAM · storage</text>
      <path d="M165 118 V138 M85 138 H245" />
      <path class="arrow" d="M85 138 V180" />
      <path class="arrow" d="M245 138 V180" />
      <rect x="10" y="182" width="150" height="52" rx="8" />
      <text x="85" y="203">Lab guide</text>
      <text class="sub" x="85" y="222">one active at a time</text>
      <rect x="170" y="182" width="150" height="52" rx="8" />
      <text x="245" y="203">Quiz</text>
      <text class="sub" x="245" y="222">one or more</text>
      <path class="arrow" d="M85 234 V262" />
      <rect x="10" y="264" width="150" height="40" rx="8" />
      <text x="85" y="289">Lab guide pages</text>
    </svg>
  `,
})
export class CourseBuilderDiagram {}
