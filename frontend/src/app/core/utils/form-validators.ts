import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';
import { ApiErrorResponse } from '../models/api.models';

export function todayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function notPastDateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string | null;
    if (!value) {
      return null;
    }
    return value < todayIsoDate() ? { pastDate: true } : null;
  };
}

export function endAfterStartValidator(startField = 'startTime', endField = 'endTime'): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const start = group.get(startField)?.value as string | null;
    const end = group.get(endField)?.value as string | null;
    if (!start || !end) {
      return null;
    }
    return end <= start ? { endBeforeStart: true } : null;
  };
}

export function applyBackendFieldErrors(form: FormGroup, error: unknown): string {
  const httpErr = error as HttpErrorResponse | null;
  const apiError = httpErr?.error as Partial<ApiErrorResponse> | null;

  if (apiError?.fieldErrors && Array.isArray(apiError.fieldErrors)) {
    for (const fe of apiError.fieldErrors) {
      const control = form.get(fe.field);
      if (control) {
        control.setErrors({ ...(control.errors ?? {}), serverError: fe.message });
        control.markAsTouched();
      }
    }
  }

  return apiError?.message || 'Unable to save changes. Please verify your inputs.';
}
