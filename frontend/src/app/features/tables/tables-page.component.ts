import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DiningTable, TableStatus } from '../../core/models/api.models';
import { NotificationService } from '../../core/services/notification.service';
import { DiningTableService } from '../../core/services/rms.services';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { DataTableToolbarComponent, SortOption } from '../../shared/components/data-table-toolbar.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { TableFormDialogComponent } from './table-form-dialog.component';

@Component({
  selector: 'app-tables-page',
  standalone: true,
  imports: [
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
    MatPaginatorModule,
    MatTooltipModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    DataTableToolbarComponent,
    LoadingSpinnerComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-page-header
      title="Dining Tables"
      subtitle="Floor seating layout, table capacities, sections, and live operational statuses"
      icon="table_restaurant"
    >
      <button mat-flat-button color="primary" (click)="openTableDialog()">
        <mat-icon>add</mat-icon>
        Add Table
      </button>
    </app-page-header>

    <div class="rms-card">
      <app-data-table-toolbar
        [search]="search()"
        searchPlaceholder="Search by table number or section..."
        [sort]="sort()"
        [sortOptions]="sortOptions"
        (searchChange)="onSearch($event)"
        (sortChange)="onSort($event)"
      >
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="filter-select">
          <mat-label>Status</mat-label>
          <mat-select [value]="statusFilter()" (selectionChange)="onStatusFilter($event.value)">
            <mat-option [value]="null">All Statuses</mat-option>
            <mat-option value="AVAILABLE">Available</mat-option>
            <mat-option value="RESERVED">Reserved</mat-option>
            <mat-option value="OCCUPIED">Occupied</mat-option>
            <mat-option value="INACTIVE">Inactive</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="filter-select">
          <mat-label>Min Capacity</mat-label>
          <mat-select [value]="minCapacity()" (selectionChange)="onCapacityFilter($event.value)">
            <mat-option [value]="null">Any Size</mat-option>
            <mat-option [value]="2">2+ Guests</mat-option>
            <mat-option [value]="4">4+ Guests</mat-option>
            <mat-option [value]="6">6+ Guests</mat-option>
            <mat-option [value]="8">8+ Guests</mat-option>
          </mat-select>
        </mat-form-field>
      </app-data-table-toolbar>

      @if (loading()) {
        <app-loading-spinner message="Loading dining tables..." />
      } @else if (tables().length === 0) {
        <app-empty-state
          icon="table_restaurant"
          title="No dining tables found"
          message="Try clearing filters or add a new dining table."
        >
          <button mat-flat-button color="primary" (click)="openTableDialog()">Add Table</button>
        </app-empty-state>
      } @else {
        <div class="floor-grid">
          @for (t of tables(); track t.tableId) {
            <div class="table-tile" [class]="'status-' + t.tableStatus.toLowerCase()">
              <div class="tile-header">
                <span class="table-num">{{ t.tableNumber }}</span>
                <app-status-badge [value]="t.tableStatus" />
              </div>

              <div class="tile-meta">
                <div class="meta-line">
                  <mat-icon>groups</mat-icon>
                  <span>Seats up to <strong>{{ t.seatingCapacity }}</strong> guests</span>
                </div>
                <div class="meta-line">
                  <mat-icon>place</mat-icon>
                  <span>{{ t.sectionName }}</span>
                </div>
              </div>

              <div class="tile-actions">
                <button mat-stroked-button (click)="openTableDialog(t)">
                  <mat-icon>edit</mat-icon>
                  Edit
                </button>
                @if (t.tableStatus !== 'INACTIVE') {
                  <button
                    mat-stroked-button
                    matTooltip="Mark table INACTIVE (recommended if table has reservations)"
                    (click)="deactivateTable(t)"
                  >
                    <mat-icon>block</mat-icon>
                    Deactivate
                  </button>
                } @else {
                  <button
                    mat-stroked-button
                    color="primary"
                    (click)="reactivateTable(t)"
                  >
                    <mat-icon>check_circle</mat-icon>
                    Activate
                  </button>
                }
                <button mat-icon-button color="warn" matTooltip="Delete table" (click)="deleteTable(t)">
                  <mat-icon>delete</mat-icon>
                </button>
              </div>
            </div>
          }
        </div>

        <mat-paginator
          [length]="total()"
          [pageIndex]="page()"
          [pageSize]="size()"
          [pageSizeOptions]="[8, 12, 20]"
          (page)="onPage($event)"
        />
      }
    </div>
  `,
  styles: `
    .filter-select { width: 160px; }
    .floor-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 16px;
      padding: 20px;
    }
    .table-tile {
      border-radius: 12px;
      border: 1px solid var(--rms-border);
      border-top-width: 4px;
      padding: 16px;
      background: var(--rms-surface);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .status-available { border-top-color: #16a34a; }
    .status-reserved  { border-top-color: #2563eb; }
    .status-occupied  { border-top-color: #d97706; }
    .status-inactive  { border-top-color: #64748b; opacity: 0.85; }
    .tile-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .table-num {
      font-size: 1.25rem;
      font-weight: 700;
    }
    .tile-meta {
      display: flex;
      flex-direction: column;
      gap: 6px;
      color: var(--rms-muted);
      font-size: 0.88rem;
    }
    .meta-line {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .meta-line mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .tile-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid var(--rms-border);
    }
    .tile-actions button:last-child {
      margin-left: auto;
    }
  `,
})
export class TablesPageComponent implements OnInit {
  private readonly tableService = inject(DiningTableService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);

  readonly sortOptions: SortOption[] = [
    { label: 'Table # (Asc)', value: 'tableNumber,asc' },
    { label: 'Table # (Desc)', value: 'tableNumber,desc' },
    { label: 'Capacity (High-Low)', value: 'seatingCapacity,desc' },
    { label: 'Capacity (Low-High)', value: 'seatingCapacity,asc' },
    { label: 'Section (A-Z)', value: 'sectionName,asc' },
  ];

  readonly tables = signal<DiningTable[]>([]);
  readonly total = signal(0);
  readonly page = signal(0);
  readonly size = signal(12);
  readonly search = signal('');
  readonly sort = signal('tableNumber,asc');
  readonly statusFilter = signal<TableStatus | null>(null);
  readonly minCapacity = signal<number | null>(null);
  readonly loading = signal(false);

  ngOnInit(): void {
    this.loadTables();
  }

  loadTables(): void {
    this.loading.set(true);
    this.tableService
      .list({
        q: this.search(),
        status: this.statusFilter(),
        minCapacity: this.minCapacity(),
        page: this.page(),
        size: this.size(),
        sort: this.sort(),
      })
      .subscribe({
        next: (res) => {
          this.tables.set(res.content);
          this.total.set(res.totalElements);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  onSearch(q: string): void {
    this.search.set(q);
    this.page.set(0);
    this.loadTables();
  }

  onSort(sort: string): void {
    this.sort.set(sort);
    this.loadTables();
  }

  onStatusFilter(status: TableStatus | null): void {
    this.statusFilter.set(status);
    this.page.set(0);
    this.loadTables();
  }

  onCapacityFilter(cap: number | null): void {
    this.minCapacity.set(cap);
    this.page.set(0);
    this.loadTables();
  }

  onPage(event: PageEvent): void {
    this.page.set(event.pageIndex);
    this.size.set(event.pageSize);
    this.loadTables();
  }

  openTableDialog(table?: DiningTable): void {
    const ref = this.dialog.open(TableFormDialogComponent, { data: table ?? null });
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.notification.success(table ? 'Dining table updated' : 'Dining table created');
        this.loadTables();
      }
    });
  }

  deactivateTable(table: DiningTable): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Deactivate Dining Table',
        message: `Mark Table ${table.tableNumber} as INACTIVE? It will no longer appear in availability checks or accept new reservations.`,
        confirmLabel: 'Deactivate',
        tone: 'danger',
      },
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.tableService.deactivate(table.tableId).subscribe({
        next: () => {
          this.notification.success(`Table ${table.tableNumber} deactivated`);
          this.loadTables();
        },
      });
    });
  }

  reactivateTable(table: DiningTable): void {
    this.tableService.updateStatus(table.tableId, 'AVAILABLE').subscribe({
      next: () => {
        this.notification.success(`Table ${table.tableNumber} set to AVAILABLE`);
        this.loadTables();
      },
    });
  }

  deleteTable(table: DiningTable): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete Dining Table',
        message: `Delete Table ${table.tableNumber}? Note: Tables with existing or future reservations cannot be deleted and should be deactivated instead.`,
        confirmLabel: 'Delete',
        tone: 'danger',
      },
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.tableService.delete(table.tableId).subscribe({
        next: () => {
          this.notification.success(`Deleted Table ${table.tableNumber}`);
          this.loadTables();
        },
      });
    });
  }
}
