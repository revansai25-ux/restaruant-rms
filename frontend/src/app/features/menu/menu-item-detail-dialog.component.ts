import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MenuItem } from '../../core/models/api.models';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-menu-item-detail-dialog',
  standalone: true,
  imports: [CurrencyPipe, MatDialogModule, MatButtonModule, StatusBadgeComponent],
  template: `
    <h2 mat-dialog-title>{{ item.itemName }}</h2>
    <mat-dialog-content class="detail-grid">
      <div class="row">
        <span class="lbl">Item Code</span>
        <span class="val mono">{{ item.itemCode }}</span>
      </div>
      <div class="row">
        <span class="lbl">Category</span>
        <span class="val">
          {{ item.categoryName }}
          @if (!item.categoryActive) {
            <app-status-badge value="INACTIVE" label="Category Inactive" />
          }
        </span>
      </div>
      <div class="row">
        <span class="lbl">Price</span>
        <span class="val price">{{ item.price | currency }}</span>
      </div>
      <div class="row">
        <span class="lbl">Dietary Label</span>
        <app-status-badge [value]="item.dietaryLabel" />
      </div>
      <div class="row">
        <span class="lbl">Availability</span>
        <app-status-badge [value]="item.availabilityStatus" />
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-flat-button color="primary" (click)="dialogRef.close()">Close</button>
    </mat-dialog-actions>
  `,
  styles: `
    .detail-grid {
      min-width: 340px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding-top: 8px;
    }
    .row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--rms-border);
      padding-bottom: 8px;
      gap: 12px;
    }
    .lbl { color: var(--rms-muted); font-size: 0.85rem; }
    .val { font-weight: 600; }
    .mono { font-family: monospace; }
    .price { font-size: 1.1rem; color: var(--rms-brand); }
  `,
})
export class MenuItemDetailDialogComponent {
  readonly item = inject<MenuItem>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<MenuItemDetailDialogComponent>);
}
