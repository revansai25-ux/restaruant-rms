import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MenuCategory } from '../../core/models/api.models';
import { MenuCategoryService } from '../../core/services/rms.services';
import { applyBackendFieldErrors } from '../../core/utils/form-validators';

@Component({
  selector: 'app-category-form-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSlideToggleModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data ? 'Edit Menu Category' : 'New Menu Category' }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="form-body">
        @if (serverMessage()) {
          <div class="error-banner">{{ serverMessage() }}</div>
        }

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Category Name</mat-label>
          <input matInput formControlName="categoryName" placeholder="e.g., Wood-Fired Pizzas" />
          @if (form.controls.categoryName.hasError('required')) {
            <mat-error>Category name is required</mat-error>
          } @else if (form.controls.categoryName.hasError('minlength')) {
            <mat-error>Minimum 2 characters required</mat-error>
          } @else if (form.controls.categoryName.hasError('serverError')) {
            <mat-error>{{ form.controls.categoryName.getError('serverError') }}</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Description</mat-label>
          <textarea matInput rows="3" formControlName="description" placeholder="Optional category description"></textarea>
          @if (form.controls.description.hasError('maxlength')) {
            <mat-error>Maximum 500 characters</mat-error>
          }
        </mat-form-field>

        <mat-slide-toggle formControlName="active" color="primary">
          Active (visible for menu selection)
        </mat-slide-toggle>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close()">Cancel</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">
          {{ saving() ? 'Saving...' : (data ? 'Update Category' : 'Create Category') }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .form-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 360px;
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
export class CategoryFormDialogComponent {
  readonly data = inject<MenuCategory | null>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<CategoryFormDialogComponent>);
  private readonly fb = inject(FormBuilder);
  private readonly categoryService = inject(MenuCategoryService);

  readonly saving = signal(false);
  readonly serverMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    categoryName: [
      this.data?.categoryName ?? '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(100)],
    ],
    description: [this.data?.description ?? '', [Validators.maxLength(500)]],
    active: [this.data?.active ?? true],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.serverMessage.set(null);

    const payload = {
      categoryName: this.form.controls.categoryName.value.trim(),
      description: this.form.controls.description.value.trim() || null,
      active: this.form.controls.active.value,
    };

    const req$ = this.data
      ? this.categoryService.update(this.data.categoryId, payload)
      : this.categoryService.create(payload);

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
