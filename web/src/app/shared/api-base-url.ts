import { InjectionToken } from '@angular/core';
import { environment } from '../../environments/environment';

/** Origin of the contact API: the production host, or '' (same origin, via the dev proxy) in development. */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => environment.apiBaseUrl,
});
