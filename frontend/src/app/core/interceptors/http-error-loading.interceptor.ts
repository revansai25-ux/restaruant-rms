import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, throwError } from 'rxjs';
import { ApiErrorResponse } from '../models/api.models';
import { LoadingService } from '../services/loading.service';
import { NotificationService } from '../services/notification.service';

export const httpErrorLoadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loadingService = inject(LoadingService);
  const notification = inject(NotificationService);

  loadingService.start();

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const apiError = error.error as Partial<ApiErrorResponse> | null;
      const message =
        apiError?.message ||
        (error.status === 0
          ? 'Unable to connect to the backend API (http://localhost:8080). Verify Spring Boot is running.'
          : `Request failed with status ${error.status}`);

      notification.error(message);
      return throwError(() => error);
    }),
    finalize(() => loadingService.stop())
  );
};
