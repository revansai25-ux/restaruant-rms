import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { DiningTable, TableStatus } from '../../core/models/api.models';
import { DiningTableService } from '../../core/services/rms.services';
import { applyBackendFieldErrors } from '../../core/utils/form-validators';

@Component({
  selector: 'app-table-form-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data ? 'Edit Dining Table' : 'Add Dining Table' }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="form-body">
        @if (serverMessage()) {
          <div class="error-banner">{{ serverMessage() }}</div>
        }

        <div class="rms-grid-2">
          <mat-form-field appearance="outline">
            <mat-label>Table Number</mat-label>
            <input matInput formControlName="tableNumber" placeholder="e.g., T11" />
            @if (form.controls.tableNumber.hasError('required')) {
              <mat-error>Table number is required</mat-error>
            } @else if (form.controls.tableNumber.hasError('serverError')) {
              <mat-error>{{ form.controls.tableNumber.getError('serverError') }}</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Seating Capacity (1-20)</mat-label>
            <input matInput type="number" formControlName="seatingCapacity" />
            @if (form.controls.seatingCapacity.hasError('required')) {
              <mat-error>Capacity is required</mat-error>
            } @else if (form.controls.seatingCapacity.hasError('min')) {
              <mat-error>Minimum capacity is 1</mat-error>
            } @else if (form.controls.seatingCapacity.hasError('max')) {
              <mat-error>Maximum capacity is 20</mat-error>
            }
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Section Name</mat-label>
          <input matInput formControlName="sectionName" placeholder="Main Hall, Window, Patio, Private Dining" />
          @if (form.controls.sectionName.hasError('required')) {
            <mat-error>Section name is required</mat-error>
          } @else if (form.controls.sectionName.hasError('minlength')) {
            <mat-error>Minimum 2 characters</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Table Status</mat-label>
          <mat-select formControlName="tableStatus">
            <mat-option value="AVAILABLE">Available</mat-option>
            <mat-option value="RESERVED">Reserved</mat-option>
            <mat-option value="OCCUPIED">Occupied</mat-option>
            <mat-option value="INACTIVE">Inactive (not bookable)</mat-option>
          </mat-select>
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close()">Cancel</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">
          {{ saving() ? 'Saving...' : (data ? 'Update Table' : 'Create Table') }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .form-body {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 400px;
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
export class TableFormDialogComponent {
  readonly data = inject<DiningTable | null>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<TableFormDialogComponent>);
  private readonly fb = inject(FormBuilder);
  private readonly tableService = inject(DiningTableService);

  readonly saving = signal(false);
  readonly serverMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    tableNumber: [
      this.data?.tableNumber ?? '',
      [Validators.required, Validators.maxLength(20)],
    ],
    seatingCapacity: [
      this.data?.seatingCapacity ?? 4,
      [Validators.required, Validators.min(1), Validators.max(20)],
    ],
    sectionName: [
      this.data?.sectionName ?? 'Main Hall',
      [Validators.required, Validators.minLength(2), Validators.maxLength(60)],
    ],
    tableStatus: [this.data?.tableStatus ?? ('AVAILABLE' as TableStatus), [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.serverMessage.set(null);

    const v = this.form.getRawValue();
    const payload = {
      tableNumber: v.tableNumber.trim().toUpperCase(),
      seatingCapacity: Number(v.seatingCapacity),
      sectionName: v.sectionName.trim(),
      tableStatus: v.tableStatus,
    };

    const req$ = this.data
      ? this.tableService.update(this.data.tableId, payload)
      : this.tableService.create(payload);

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
