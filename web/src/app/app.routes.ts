import { Routes } from '@angular/router';
import { HomePage } from './home/home-page';
import { NOT_FOUND } from './content/not-found';
import { NotFoundPage } from './not-found/not-found-page';

/** Route data read by AppShell: `dock: false` leaves the Dock out (spec §3.1). */
export interface ShellRouteData {
  readonly dock?: boolean;
}

const notFound = {
  component: NotFoundPage,
  title: NOT_FOUND.title,
  data: { dock: false } satisfies ShellRouteData,
};

export const routes: Routes = [
  { path: '', component: HomePage, title: 'Ammaar Zaki · Software Engineer' },
  { path: '404', ...notFound },
  // Unknown URLs render the 404 page in place, so the URL Static Web Apps served it at is kept.
  { path: '**', ...notFound },
];
