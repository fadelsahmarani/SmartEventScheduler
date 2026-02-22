import { inject } from '@angular/core';
import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
  HttpHandlerFn,
  HttpEvent
} from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, throwError } from 'rxjs';
import { TokenService } from '../services/token.service';
import { NotificationService } from '../services/notification.service';

export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
  const tokenService = inject(TokenService);
  const router = inject(Router);
  const notificationService = inject(NotificationService);

  const token = tokenService.getToken();
  const authorizedRequest = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        handleHttpError(error, router, tokenService, notificationService);
      }
      return throwError(() => error);
    })
  );
};

function handleHttpError(
  error: HttpErrorResponse,
  router: Router,
  tokenService: TokenService,
  notificationService: NotificationService
): void {
  switch (error.status) {
    case 401:
      tokenService.removeToken();
      router.navigate(['/auth/login'], {
        queryParams: { returnUrl: router.url }
      });
      break;

    case 403:
      notificationService.error('You do not have permission to perform this action.');
      router.navigate(['/forbidden']);
      break;

    case 0:
      notificationService.error(
        'Unable to reach the server. Please check your connection and try again.'
      );
      break;

    case 500:
      notificationService.error('An unexpected server error occurred. Please try again later.');
      break;

    default:
      break;
  }
}
