import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, throwError } from 'rxjs';
import { ApiErrorResponse } from '../models/api.models';
import { LoadingService } from '../services/loading.service';
import { NotificationService } from '../services/notification.service';

export const SKIP_ERROR_TOAST = new HttpContextToken<boolean>(() => false);

export const httpErrorLoadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loadingService = inject(LoadingService);
  const notification = inject(NotificationService);
  const skipToast = req.context.get(SKIP_ERROR_TOAST);

  loadingService.start();

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (!skipToast) {
        const apiError = error.error as Partial<ApiErrorResponse> | null;
        const message =
          apiError?.message ||
          (error.status === 0
            ? 'Unable to connect to the backend API (http://localhost:8080). Verify Spring Boot is running.'
            : `Request failed with status ${error.status}`);

        notification.error(message);
      }
      return throwError(() => error);
    }),
    finalize(() => loadingService.stop())
  );
};
