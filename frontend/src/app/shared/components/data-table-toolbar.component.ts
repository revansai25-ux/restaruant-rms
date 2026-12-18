import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';

export interface SortOption {
  label: string;
  value: string;
}

@Component({
  selector: 'app-data-table-toolbar',
  standalone: true,
  imports: [
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatSelectModule,
    MatButtonModule,
    MatPaginatorModule,
  ],
  template: `
    <div class="toolbar-row">
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="search-field">
        <mat-icon matPrefix>search</mat-icon>
        <input
          matInput
          [ngModel]="search()"
          (ngModelChange)="searchChange.emit($event)"
          [placeholder]="searchPlaceholder()"
        />
        @if (search()) {
          <button mat-icon-button matSuffix aria-label="Clear search" (click)="searchChange.emit('')">
            <mat-icon>close</mat-icon>
          </button>
        }
      </mat-form-field>

      <div class="filters">
        <ng-content />
        @if (sortOptions().length > 0) {
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="sort-field">
            <mat-label>Sort by</mat-label>
            <mat-select [value]="sort()" (selectionChange)="sortChange.emit($event.value)">
              @for (opt of sortOptions(); track opt.value) {
                <mat-option [value]="opt.value">{{ opt.label }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        }
      </div>
    </div>
  `,
  styles: `
    .toolbar-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding: 16px;
      border-bottom: 1px solid var(--rms-border);
    }
    .search-field {
      min-width: 240px;
      flex: 1 1 280px;
      max-width: 420px;
    }
    .filters {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }
    .sort-field {
      width: 190px;
    }
  `,
})
export class DataTableToolbarComponent {
  readonly search = input<string>('');
  readonly searchPlaceholder = input<string>('Search...');
  readonly sort = input<string>('');
  readonly sortOptions = input<SortOption[]>([]);

  readonly searchChange = output<string>();
  readonly sortChange = output<string>();
  readonly pageChange = output<PageEvent>();
}
