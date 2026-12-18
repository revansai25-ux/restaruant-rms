import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { Reservation, ReservationStatus } from '../../core/models/api.models';
import { NotificationService } from '../../core/services/notification.service';
import { ReservationService } from '../../core/services/rms.services';
import { todayIsoDate } from '../../core/utils/form-validators';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { DataTableToolbarComponent, SortOption } from '../../shared/components/data-table-toolbar.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-reservations-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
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
      title="Table Reservations"
      subtitle="Manage bookings, switch between List and Day Schedule views, check in guests, or cancel slots"
      icon="event_seat"
    >
      <mat-button-toggle-group
        [value]="viewMode()"
        (change)="switchView($event.value)"
        aria-label="Reservation view mode"
      >
        <mat-button-toggle value="list">
          <mat-icon>view_list</mat-icon>
          List
        </mat-button-toggle>
        <mat-button-toggle value="day">
          <mat-icon>calendar_today</mat-icon>
          Day View
        </mat-button-toggle>
      </mat-button-toggle-group>

      <a mat-flat-button color="primary" routerLink="/reservations/new">
        <mat-icon>add</mat-icon>
        New Reservation
      </a>
    </app-page-header>

    @if (viewMode() === 'list') {
      <div class="rms-card">
        <app-data-table-toolbar
          [search]="search()"
          searchPlaceholder="Search by code, customer, phone, or table..."
          [sort]="sort()"
          [sortOptions]="sortOptions"
          (searchChange)="onSearch($event)"
          (sortChange)="onSort($event)"
        >
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="filter-field">
            <mat-label>Date</mat-label>
            <input
              matInput
              type="date"
              [ngModel]="dateFilter()"
              (ngModelChange)="onDateFilter($event)"
            />
          </mat-form-field>

          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="filter-field">
            <mat-label>Status</mat-label>
            <mat-select [value]="statusFilter()" (selectionChange)="onStatusFilter($event.value)">
              <mat-option [value]="null">All Statuses</mat-option>
              <mat-option value="BOOKED">Booked</mat-option>
              <mat-option value="CHECKED_IN">Checked In</mat-option>
              <mat-option value="COMPLETED">Completed</mat-option>
              <mat-option value="CANCELLED">Cancelled</mat-option>
              <mat-option value="NO_SHOW">No Show</mat-option>
            </mat-select>
          </mat-form-field>

          @if (dateFilter() || statusFilter() || search()) {
            <button mat-button (click)="clearFilters()">Reset</button>
          }
        </app-data-table-toolbar>

        @if (loading()) {
          <app-loading-spinner message="Loading reservations..." />
        } @else if (reservations().length === 0) {
          <app-empty-state
            icon="event_busy"
            title="No reservations found"
            message="Try adjusting your date or status filter, or create a new table booking."
          >
            <a mat-flat-button color="primary" routerLink="/reservations/new">New Reservation</a>
          </app-empty-state>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Customer</th>
                  <th>Date &amp; Slot</th>
                  <th>Table</th>
                  <th>Guests</th>
                  <th>Status</th>
                  <th class="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (r of reservations(); track r.reservationId) {
                  <tr>
                    <td class="mono">{{ r.reservationCode }}</td>
                    <td>
                      <a [routerLink]="['/customers', r.customerId]" class="customer-link">
                        {{ r.customerName }}
                      </a>
                      <div class="muted">{{ r.customerPhone }}</div>
                    </td>
                    <td>
                      <div class="fw-600">{{ r.reservationDate }}</div>
                      <div class="muted">{{ r.startTime.slice(0, 5) }} &ndash; {{ r.endTime.slice(0, 5) }}</div>
                    </td>
                    <td>
                      <div class="fw-600">{{ r.tableNumber }}</div>
                      <div class="muted">{{ r.tableSection }} (cap {{ r.tableCapacity }})</div>
                    </td>
                    <td>{{ r.guestCount }}</td>
                    <td><app-status-badge [value]="r.status" /></td>
                    <td class="right actions-cell">
                      @if (r.status === 'BOOKED') {
                        <button
                          mat-icon-button
                          color="primary"
                          [disabled]="!isToday(r.reservationDate)"
                          [matTooltip]="isToday(r.reservationDate) ? 'Check in guest' : 'Check-in is only allowed on the reservation date'"
                          (click)="checkIn(r)"
                        >
                          <mat-icon>login</mat-icon>
                        </button>
                      }
                      @if (r.status === 'CHECKED_IN') {
                        <button
                          mat-icon-button
                          color="primary"
                          matTooltip="Mark completed & free table"
                          (click)="complete(r)"
                        >
                          <mat-icon>task_alt</mat-icon>
                        </button>
                      }
                      @if (r.status === 'BOOKED' || r.status === 'CHECKED_IN') {
                        <a
                          mat-icon-button
                          [routerLink]="['/reservations', r.reservationId, 'edit']"
                          matTooltip="Edit reservation"
                        >
                          <mat-icon>edit</mat-icon>
                        </a>
                        <button
                          mat-icon-button
                          color="warn"
                          matTooltip="Cancel reservation & free slot"
                          (click)="cancelReservation(r)"
                        >
                          <mat-icon>cancel</mat-icon>
                        </button>
                      }
                      <button
                        mat-icon-button
                        matTooltip="Delete record"
                        (click)="deleteReservation(r)"
                      >
                        <mat-icon>delete_outline</mat-icon>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <mat-paginator
            [length]="total()"
            [pageIndex]="page()"
            [pageSize]="size()"
            [pageSizeOptions]="[5, 10, 20, 50]"
            (page)="onPage($event)"
          />
        }
      </div>
    } @else {
      <!-- DAY / CALENDAR VIEW -->
      <div class="rms-card day-view">
        <div class="day-bar">
          <div class="day-nav">
            <button mat-stroked-button (click)="shiftDay(-1)">
              <mat-icon>chevron_left</mat-icon>
              Prev Day
            </button>
            <button mat-stroked-button (click)="goToday()">Today</button>
            <button mat-stroked-button (click)="shiftDay(1)">
              Next Day
              <mat-icon>chevron_right</mat-icon>
            </button>
          </div>

          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="day-picker">
            <mat-label>Selected Date</mat-label>
            <input
              matInput
              type="date"
              [ngModel]="dayViewDate()"
              (ngModelChange)="onDayDateChange($event)"
            />
          </mat-form-field>

          <div class="day-summary">
            <strong>{{ dayReservations().length }}</strong> reservations on {{ dayViewDate() }}
          </div>
        </div>

        @if (dayLoading()) {
          <app-loading-spinner message="Loading day schedule..." />
        } @else if (dayReservations().length === 0) {
          <app-empty-state
            icon="event_available"
            title="All tables open on {{ dayViewDate() }}"
            message="No bookings scheduled for this date yet."
          >
            <a
              mat-flat-button
              color="primary"
              routerLink="/reservations/new"
              [queryParams]="{ date: dayViewDate() }"
            >
              Book a Table for {{ dayViewDate() }}
            </a>
          </app-empty-state>
        } @else {
          <div class="timeline-grid">
            @for (r of sortedDayReservations(); track r.reservationId) {
              <div class="timeline-card" [class]="'border-' + r.status.toLowerCase()">
                <div class="tl-top">
                  <span class="tl-slot">
                    <mat-icon>schedule</mat-icon>
                    {{ r.startTime.slice(0, 5) }} &ndash; {{ r.endTime.slice(0, 5) }}
                  </span>
                  <app-status-badge [value]="r.status" />
                </div>

                <div class="tl-body">
                  <div class="tl-guest">{{ r.customerName }}</div>
                  <div class="tl-meta">
                    <span><mat-icon>table_restaurant</mat-icon> {{ r.tableNumber }} ({{ r.tableSection }})</span>
                    <span><mat-icon>groups</mat-icon> {{ r.guestCount }} / {{ r.tableCapacity }} guests</span>
                  </div>
                  @if (r.specialRequest) {
                    <div class="tl-note">"{{ r.specialRequest }}"</div>
                  }
                </div>

                <div class="tl-actions">
                  @if (r.status === 'BOOKED' && isToday(r.reservationDate)) {
                    <button mat-flat-button color="primary" (click)="checkIn(r)">Check In</button>
                  }
                  @if (r.status === 'CHECKED_IN') {
                    <button mat-flat-button color="primary" (click)="complete(r)">Complete</button>
                  }
                  @if (r.status === 'BOOKED' || r.status === 'CHECKED_IN') {
                    <a mat-stroked-button [routerLink]="['/reservations', r.reservationId, 'edit']">Edit</a>
                    <button mat-stroked-button color="warn" (click)="cancelReservation(r)">Cancel</button>
                  }
                </div>
              </div>
            }
          </div>
        }
      </div>
    }
  `,
  styles: `
    .filter-field { width: 165px; }
    .table-wrap { overflow-x: auto; }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.9rem;
    }
    .data-table th, .data-table td {
      padding: 13px 14px;
      text-align: left;
      border-bottom: 1px solid var(--rms-border);
    }
    .data-table th {
      font-size: 0.77rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--rms-muted);
      background: var(--rms-surface-alt);
    }
    .data-table tr:hover td { background: var(--rms-surface-alt); }
    .customer-link {
      color: var(--rms-brand);
      font-weight: 600;
      text-decoration: none;
    }
    .fw-600 { font-weight: 600; }
    .mono { font-family: monospace; font-size: 0.83rem; }
    .muted { font-size: 0.8rem; color: var(--rms-muted); }
    .right { text-align: right !important; }
    .actions-cell { white-space: nowrap; }

    .day-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding: 16px 20px;
      border-bottom: 1px solid var(--rms-border);
    }
    .day-nav { display: flex; gap: 8px; flex-wrap: wrap; }
    .day-picker { width: 190px; }
    .day-summary { color: var(--rms-muted); font-size: 0.9rem; }
    .timeline-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 16px;
      padding: 20px;
    }
    .timeline-card {
      border: 1px solid var(--rms-border);
      border-left-width: 4px;
      border-radius: 12px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: var(--rms-surface);
    }
    .border-booked { border-left-color: #2563eb; }
    .border-checked_in { border-left-color: #d97706; }
    .border-completed { border-left-color: #16a34a; }
    .border-cancelled, .border-no_show { border-left-color: #dc2626; opacity: 0.75; }
    .tl-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .tl-slot {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-weight: 700;
      color: var(--rms-brand);
      font-size: 0.9rem;
    }
    .tl-slot mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .tl-guest { font-size: 1.02rem; font-weight: 700; margin-bottom: 6px; }
    .tl-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      color: var(--rms-muted);
      font-size: 0.84rem;
    }
    .tl-meta span { display: inline-flex; align-items: center; gap: 4px; }
    .tl-meta mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .tl-note {
      margin-top: 8px;
      font-size: 0.82rem;
      font-style: italic;
      color: var(--rms-muted);
      background: var(--rms-surface-alt);
      padding: 6px 10px;
      border-radius: 6px;
    }
    .tl-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid var(--rms-border);
    }
  `,
})
export class ReservationsPageComponent implements OnInit {
  private readonly reservationService = inject(ReservationService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);

  readonly sortOptions: SortOption[] = [
    { label: 'Date (Newest)', value: 'reservationDate,desc' },
    { label: 'Date (Oldest)', value: 'reservationDate,asc' },
    { label: 'Start Time (Asc)', value: 'startTime,asc' },
    { label: 'Guests (High-Low)', value: 'guestCount,desc' },
  ];

  readonly viewMode = signal<'list' | 'day'>('list');

  // List view state
  readonly reservations = signal<Reservation[]>([]);
  readonly total = signal(0);
  readonly page = signal(0);
  readonly size = signal(10);
  readonly search = signal('');
  readonly dateFilter = signal('');
  readonly statusFilter = signal<ReservationStatus | null>(null);
  readonly sort = signal('reservationDate,desc');
  readonly loading = signal(false);

  // Day view state
  readonly dayViewDate = signal(todayIsoDate());
  readonly dayReservations = signal<Reservation[]>([]);
  readonly dayLoading = signal(false);
  readonly sortedDayReservations = computed(() =>
    [...this.dayReservations()].sort((a, b) => a.startTime.localeCompare(b.startTime))
  );

  ngOnInit(): void {
    this.loadList();
  }

  switchView(mode: 'list' | 'day'): void {
    this.viewMode.set(mode);
    if (mode === 'day') {
      this.loadDaySchedule();
    } else {
      this.loadList();
    }
  }

  loadList(): void {
    this.loading.set(true);
    this.reservationService
      .list({
        q: this.search(),
        date: this.dateFilter() || null,
        status: this.statusFilter(),
        page: this.page(),
        size: this.size(),
        sort: this.sort(),
      })
      .subscribe({
        next: (res) => {
          this.reservations.set(res.content);
          this.total.set(res.totalElements);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  loadDaySchedule(): void {
    this.dayLoading.set(true);
    this.reservationService
      .list({
        date: this.dayViewDate(),
        page: 0,
        size: 100,
        sort: 'startTime,asc',
      })
      .subscribe({
        next: (res) => {
          this.dayReservations.set(res.content);
          this.dayLoading.set(false);
        },
        error: () => this.dayLoading.set(false),
      });
  }

  refreshActiveView(): void {
    if (this.viewMode() === 'day') {
      this.loadDaySchedule();
    } else {
      this.loadList();
    }
  }

  onSearch(q: string): void {
    this.search.set(q);
    this.page.set(0);
    this.loadList();
  }

  onDateFilter(date: string): void {
    this.dateFilter.set(date);
    this.page.set(0);
    this.loadList();
  }

  onStatusFilter(status: ReservationStatus | null): void {
    this.statusFilter.set(status);
    this.page.set(0);
    this.loadList();
  }

  onSort(sort: string): void {
    this.sort.set(sort);
    this.loadList();
  }

  onPage(event: PageEvent): void {
    this.page.set(event.pageIndex);
    this.size.set(event.pageSize);
    this.loadList();
  }

  clearFilters(): void {
    this.search.set('');
    this.dateFilter.set('');
    this.statusFilter.set(null);
    this.page.set(0);
    this.loadList();
  }

  onDayDateChange(date: string): void {
    if (!date) return;
    this.dayViewDate.set(date);
    this.loadDaySchedule();
  }

  shiftDay(delta: number): void {
    const [y, m, d] = this.dayViewDate().split('-').map(Number);
    const dt = new Date(y, m - 1, d + delta);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    this.dayViewDate.set(iso);
    this.loadDaySchedule();
  }

  goToday(): void {
    this.dayViewDate.set(todayIsoDate());
    this.loadDaySchedule();
  }

  isToday(dateStr: string): boolean {
    return dateStr === todayIsoDate();
  }

  checkIn(r: Reservation): void {
    this.reservationService.checkIn(r.reservationId).subscribe({
      next: () => {
        this.notification.success(`Checked in ${r.customerName} (${r.reservationCode})`);
        this.refreshActiveView();
      },
    });
  }

  complete(r: Reservation): void {
    this.reservationService.complete(r.reservationId).subscribe({
      next: () => {
        this.notification.success(`Reservation ${r.reservationCode} completed`);
        this.refreshActiveView();
      },
    });
  }

  cancelReservation(r: Reservation): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Cancel Reservation',
        message: `Cancel reservation ${r.reservationCode} for ${r.customerName} on ${r.reservationDate} (${r.startTime.slice(0, 5)}-${r.endTime.slice(0, 5)})? Table ${r.tableNumber} will become bookable again for this time slot.`,
        confirmLabel: 'Cancel Reservation',
        tone: 'danger',
      },
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.reservationService.cancel(r.reservationId).subscribe({
        next: () => {
          this.notification.success(`Cancelled ${r.reservationCode}; time slot is now free`);
          this.refreshActiveView();
        },
      });
    });
  }

  deleteReservation(r: Reservation): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete Reservation Record',
        message: `Permanently delete reservation ${r.reservationCode}?`,
        confirmLabel: 'Delete',
        tone: 'danger',
      },
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.reservationService.delete(r.reservationId).subscribe({
        next: () => {
          this.notification.success(`Deleted reservation ${r.reservationCode}`);
          this.refreshActiveView();
        },
      });
    });
  }
}
