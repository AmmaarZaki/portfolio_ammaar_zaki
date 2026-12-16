import { Signal, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import type { ShellRouteData } from '../app.routes';

/** The current page's ShellRouteData (from the deepest active route), updated after each navigation. */
export function injectShellRouteData(): Signal<ShellRouteData> {
  const router = inject(Router);
  const read = (): ShellRouteData => {
    let route: ActivatedRouteSnapshot = router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return route.data;
  };
  return toSignal(
    router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(read),
    ),
    { initialValue: read() },
  );
}
