import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Creates a route guard that allows access only to users who hold at least one
 * of the specified roles. Unauthenticated users are redirected to the login
 * page; authenticated users without the required roles are redirected to the
 * forbidden page.
 *
 * Usage in route configuration:
 * ```typescript
 * {
 *   path: 'admin',
 *   canActivate: [roleGuard(['Admin'])],
 *   loadComponent: () => import('./admin/admin.component')
 * }
 * ```
 */
export function roleGuard(requiredRoles: string[]): CanActivateFn {
  return (_route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
      return router.createUrlTree(['/auth/login'], {
        queryParams: { returnUrl: state.url }
      });
    }

    if (authService.hasAnyRole(requiredRoles)) {
      return true;
    }

    return router.createUrlTree(['/forbidden']);
  };
}
