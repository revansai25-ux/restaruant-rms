import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  AvailabilityStatus,
  DietaryLabel,
  MenuCategory,
  MenuItem,
} from '../../core/models/api.models';
import { MenuItemService } from '../../core/services/rms.services';
import { applyBackendFieldErrors } from '../../core/utils/form-validators';

export interface MenuItemDialogData {
  item: MenuItem | null;
  categories: MenuCategory[];
}

@Component({
  selector: 'app-menu-item-form-dialog',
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
    <h2 mat-dialog-title>{{ data.item ? 'Edit Menu Item' : 'Add Menu Item' }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="form-body">
        @if (serverMessage()) {
          <div class="error-banner">{{ serverMessage() }}</div>
        }

        <div class="rms-grid-2">
          <mat-form-field appearance="outline">
            <mat-label>Item Code</mat-label>
            <input matInput formControlName="itemCode" placeholder="e.g., MAIN-006" />
            @if (form.controls.itemCode.hasError('required')) {
              <mat-error>Item code is required</mat-error>
            } @else if (form.controls.itemCode.hasError('serverError')) {
              <mat-error>{{ form.controls.itemCode.getError('serverError') }}</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Price ($)</mat-label>
            <input matInput type="number" step="0.01" formControlName="price" />
            @if (form.controls.price.hasError('required')) {
              <mat-error>Price is required</mat-error>
            } @else if (form.controls.price.hasError('min')) {
              <mat-error>Price must be greater than 0</mat-error>
            } @else if (form.controls.price.hasError('serverError')) {
              <mat-error>{{ form.controls.price.getError('serverError') }}</mat-error>
            }
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Item Name</mat-label>
          <input matInput formControlName="itemName" placeholder="e.g., Grilled Sea Bass" />
          @if (form.controls.itemName.hasError('required')) {
            <mat-error>Item name is required</mat-error>
          } @else if (form.controls.itemName.hasError('minlength')) {
            <mat-error>Minimum 2 characters</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Category</mat-label>
          <mat-select formControlName="categoryId">
            @for (cat of data.categories; track cat.categoryId) {
              <mat-option [value]="cat.categoryId" [disabled]="!cat.active && data.item?.categoryId !== cat.categoryId">
                {{ cat.categoryName }} {{ cat.active ? '' : '(Inactive)' }}
              </mat-option>
            }
          </mat-select>
          @if (form.controls.categoryId.hasError('required')) {
            <mat-error>Category is required</mat-error>
          } @else if (form.controls.categoryId.hasError('serverError')) {
            <mat-error>{{ form.controls.categoryId.getError('serverError') }}</mat-error>
          }
        </mat-form-field>

        <div class="rms-grid-2">
          <mat-form-field appearance="outline">
            <mat-label>Dietary Label</mat-label>
            <mat-select formControlName="dietaryLabel">
              @for (label of dietaryOptions; track label) {
                <mat-option [value]="label">{{ label.replace('_', ' ') }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Availability</mat-label>
            <mat-select formControlName="availabilityStatus">
              <mat-option value="AVAILABLE">Available</mat-option>
              <mat-option value="UNAVAILABLE">Unavailable</mat-option>
            </mat-select>
            @if (form.controls.availabilityStatus.hasError('serverError')) {
              <mat-error>{{ form.controls.availabilityStatus.getError('serverError') }}</mat-error>
            }
          </mat-form-field>
        </div>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close()">Cancel</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">
          {{ saving() ? 'Saving...' : (data.item ? 'Update Item' : 'Create Item') }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .form-body {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 440px;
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
export class MenuItemFormDialogComponent {
  readonly data = inject<MenuItemDialogData>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<MenuItemFormDialogComponent>);
  private readonly fb = inject(FormBuilder);
  private readonly menuItemService = inject(MenuItemService);

  readonly saving = signal(false);
  readonly serverMessage = signal<string | null>(null);
  readonly dietaryOptions: DietaryLabel[] = ['VEG', 'NON_VEG', 'VEGAN', 'GLUTEN_FREE', 'NONE'];

  readonly form = this.fb.nonNullable.group({
    itemCode: [
      this.data.item?.itemCode ?? '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(30)],
    ],
    itemName: [
      this.data.item?.itemName ?? '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(120)],
    ],
    categoryId: [
      this.data.item?.categoryId ?? (this.data.categories.find((c) => c.active)?.categoryId ?? 0),
      [Validators.required, Validators.min(1)],
    ],
    price: [this.data.item?.price ?? 12.0, [Validators.required, Validators.min(0.01)]],
    dietaryLabel: [this.data.item?.dietaryLabel ?? ('NONE' as DietaryLabel), [Validators.required]],
    availabilityStatus: [
      this.data.item?.availabilityStatus ?? ('AVAILABLE' as AvailabilityStatus),
      [Validators.required],
    ],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.serverMessage.set(null);

    const v = this.form.getRawValue();
    const payload = {
      itemCode: v.itemCode.trim().toUpperCase(),
      itemName: v.itemName.trim(),
      categoryId: Number(v.categoryId),
      price: Number(v.price),
      dietaryLabel: v.dietaryLabel,
      availabilityStatus: v.availabilityStatus,
    };

    const req$ = this.data.item
      ? this.menuItemService.update(this.data.item.menuItemId, payload)
      : this.menuItemService.create(payload);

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
