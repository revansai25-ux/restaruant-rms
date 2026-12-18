import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Customer } from '../../core/models/api.models';
import { CustomerService } from '../../core/services/rms.services';
import { applyBackendFieldErrors } from '../../core/utils/form-validators';

@Component({
  selector: 'app-customer-form-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data ? 'Edit Customer' : 'Register New Customer' }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="form-body">
        @if (serverMessage()) {
          <div class="error-banner">{{ serverMessage() }}</div>
        }

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Full Name</mat-label>
          <input matInput formControlName="customerName" placeholder="e.g., Priya Nair" />
          @if (form.controls.customerName.hasError('required')) {
            <mat-error>Customer name is required</mat-error>
          } @else if (form.controls.customerName.hasError('minlength')) {
            <mat-error>Minimum 2 characters</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Phone Number (10 digits)</mat-label>
          <input matInput formControlName="phone" placeholder="9876543210" maxlength="10" />
          @if (form.controls.phone.hasError('required')) {
            <mat-error>Phone number is required</mat-error>
          } @else if (form.controls.phone.hasError('pattern')) {
            <mat-error>Phone number must be exactly 10 digits</mat-error>
          } @else if (form.controls.phone.hasError('serverError')) {
            <mat-error>{{ form.controls.phone.getError('serverError') }}</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Email Address (Optional)</mat-label>
          <input matInput type="email" formControlName="email" placeholder="guest@example.com" />
          @if (form.controls.email.hasError('email')) {
            <mat-error>Enter a valid email address</mat-error>
          } @else if (form.controls.email.hasError('serverError')) {
            <mat-error>{{ form.controls.email.getError('serverError') }}</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Preferences &amp; Dietary Notes</mat-label>
          <textarea matInput rows="3" formControlName="notes" placeholder="Allergies, seating preference..."></textarea>
          @if (form.controls.notes.hasError('maxlength')) {
            <mat-error>Maximum 500 characters</mat-error>
          }
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close()">Cancel</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">
          {{ saving() ? 'Saving...' : (data ? 'Update Customer' : 'Register Customer') }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .form-body {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 390px;
      padding-top: 8px;
    }
    .error-banner {
      padding: 10px 12px;
      border-radius: 8px;
      background: rgba(220, 38, 38, 0.12);
      color: #b91c1c;
      font-size: 0.85rem;
    }
  `,
})
export class CustomerFormDialogComponent {
  readonly data = inject<Customer | null>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<CustomerFormDialogComponent>);
  private readonly fb = inject(FormBuilder);
  private readonly customerService = inject(CustomerService);

  readonly saving = signal(false);
  readonly serverMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    customerName: [
      this.data?.customerName ?? '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(120)],
    ],
    phone: [
      this.data?.phone ?? '',
      [Validators.required, Validators.pattern(/^[0-9]{10}$/)],
    ],
    email: [this.data?.email ?? '', [Validators.email, Validators.maxLength(150)]],
    notes: [this.data?.notes ?? '', [Validators.maxLength(500)]],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.serverMessage.set(null);

    const v = this.form.getRawValue();
    const payload = {
      customerName: v.customerName.trim(),
      phone: v.phone.trim(),
      email: v.email.trim() || null,
      notes: v.notes.trim() || null,
    };

    const req$ = this.data
      ? this.customerService.update(this.data.customerId, payload)
      : this.customerService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.dialogRef.close(saved);
      },
      error: (err) => {
        this.saving.set(false);
        this.serverMessage.set(applyBackendFieldErrors(this.form, err));
      },
    });
  }
}
