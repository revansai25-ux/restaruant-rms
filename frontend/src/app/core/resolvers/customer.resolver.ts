import { inject } from '@angular/core';
import { CanActivateFn, ResolveFn, Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Customer } from '../models/api.models';
import { CustomerService } from '../services/rms.services';

export const numericIdGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const idParam = route.paramMap.get('id');
  if (idParam && /^\d+$/.test(idParam) && Number(idParam) > 0) {
    return true;
  }
  return router.createUrlTree(['/not-found']);
};

export const customerResolver: ResolveFn<Customer | null> = (route) => {
  const customerService = inject(CustomerService);
  const router = inject(Router);
  const id = Number(route.paramMap.get('id'));
  return customerService.getById(id).pipe(
    catchError(() => {
      router.navigate(['/customers']);
      return of(null);
    })
  );
};
