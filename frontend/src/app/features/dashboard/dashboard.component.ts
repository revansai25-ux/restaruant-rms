import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { DashboardSummary, Reservation } from '../../core/models/api.models';
import { NotificationService } from '../../core/services/notification.service';
import { DashboardService, ReservationService } from '../../core/services/rms.services';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    LoadingSpinnerComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-page-header
      title="Operations Dashboard"
      subtitle="Real-time overview of today's reservations, table occupancy, menu catalog, and guests"
      icon="dashboard"
    >
      <button mat-stroked-button (click)="loadSummary()">
        <mat-icon>refresh</mat-icon>
        Refresh
      </button>
      <a mat-flat-button color="primary" routerLink="/reservations/new">
        <mat-icon>event_available</mat-icon>
        New Reservation
      </a>
    </app-page-header>

    @if (loading() && !summary()) {
      <app-loading-spinner message="Loading dashboard metrics..." />
    } @else if (summary(); as data) {
      <!-- KPI Cards -->
      <section class="rms-grid-4 kpi-grid">
        <div class="rms-card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Today's Reservations</span>
            <div class="kpi-icon orange"><mat-icon>event_seat</mat-icon></div>
          </div>
          <div class="kpi-value">{{ data.todayReservationCount }}</div>
          <div class="kpi-sub">
            {{ data.byStatusCounts['BOOKED'] ?? 0 }} booked &middot;
            {{ data.byStatusCounts['CHECKED_IN'] ?? 0 }} checked in
          </div>
        </div>

        <div class="rms-card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Tables Available</span>
            <div class="kpi-icon green"><mat-icon>table_restaurant</mat-icon></div>
          </div>
          <div class="kpi-value">
            {{ data.tableOccupancy.available }}
            <span class="kpi-total">/ {{ data.tableOccupancy.totalTables }}</span>
          </div>
          <div class="kpi-sub">
            {{ data.tableOccupancy.reserved }} reserved &middot;
            {{ data.tableOccupancy.occupied }} occupied
          </div>
        </div>

        <div class="rms-card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Registered Customers</span>
            <div class="kpi-icon blue"><mat-icon>people</mat-icon></div>
          </div>
          <div class="kpi-value">{{ data.totalCustomers }}</div>
          <div class="kpi-sub">
            <a routerLink="/customers" class="kpi-link">View directory &rarr;</a>
          </div>
        </div>

        <div class="rms-card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Active Menu Items</span>
            <div class="kpi-icon purple"><mat-icon>restaurant_menu</mat-icon></div>
          </div>
          <div class="kpi-value">
            {{ data.availableMenuItems }}
            <span class="kpi-total">/ {{ data.totalMenuItems }}</span>
          </div>
          <div class="kpi-sub">Across {{ data.totalCategories }} categories</div>
        </div>
      </section>

      <!-- Occupancy + Status Breakdown -->
      <section class="rms-grid-2 middle-grid">
        <div class="rms-card panel">
          <div class="panel-header">
            <h2>Table Occupancy Overview</h2>
            <a mat-button routerLink="/tables">Manage Tables</a>
          </div>

          <div class="stacked-bar" aria-label="Table occupancy distribution">
            @for (bar of occupancyBars(); track bar.label) {
              @if (bar.percent > 0) {
                <div
                  class="stacked-segment"
                  [style.width.%]="bar.percent"
                  [style.background]="bar.color"
                  [title]="bar.label + ': ' + bar.count"
                ></div>
              }
            }
          </div>

          <div class="occupancy-rows">
            @for (bar of occupancyBars(); track bar.label) {
              <div class="occ-row">
                <div class="occ-label-row">
                  <span class="occ-label">
                    <span class="occ-dot" [style.background]="bar.color"></span>
                    {{ bar.label }}
                  </span>
                  <span class="occ-count">{{ bar.count }} ({{ bar.percent | number:'1.0-0' }}%)</span>
                </div>
                <mat-progress-bar mode="determinate" [value]="bar.percent" />
              </div>
            }
          </div>
        </div>

        <div class="rms-card panel">
          <div class="panel-header">
            <h2>Today's Status Breakdown</h2>
            <a mat-button routerLink="/reservations">All Reservations</a>
          </div>
          <div class="status-grid">
            @for (entry of statusBreakdown(); track entry.status) {
              <div class="status-tile">
                <app-status-badge [value]="entry.status" />
                <div class="status-num">{{ entry.count }}</div>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- Today's & Upcoming Reservations -->
      <section class="rms-grid-2 bottom-grid">
        <div class="rms-card panel">
          <div class="panel-header">
            <h2>Today's Reservations ({{ data.todayReservations.length }})</h2>
            <a mat-button routerLink="/reservations">Open Schedule</a>
          </div>

          @if (data.todayReservations.length === 0) {
            <app-empty-state
              icon="event_busy"
              title="No reservations scheduled for today"
              message="Book a table to see today's seating plan here."
            />
          } @else {
            <div class="res-list">
              @for (res of data.todayReservations; track res.reservationId) {
                <div class="res-item">
                  <div class="res-main">
                    <div class="res-time">
                      {{ res.startTime.slice(0, 5) }} &ndash; {{ res.endTime.slice(0, 5) }}
                    </div>
                    <div>
                      <div class="res-customer">
                        {{ res.customerName }}
                        <span class="res-code">{{ res.reservationCode }}</span>
                      </div>
                      <div class="res-meta">
                        Table {{ res.tableNumber }} ({{ res.tableSection }}) &middot;
                        {{ res.guestCount }} guests
                      </div>
                    </div>
                  </div>
                  <div class="res-actions">
                    <app-status-badge [value]="res.status" />
                    @if (res.status === 'BOOKED') {
                      <button
                        mat-stroked-button
                        color="primary"
                        (click)="quickCheckIn(res)"
                      >
                        Check In
                      </button>
                    } @else if (res.status === 'CHECKED_IN') {
                      <button
                        mat-stroked-button
                        (click)="quickComplete(res)"
                      >
                        Complete
                      </button>
                    }
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <div class="rms-card panel">
          <div class="panel-header">
            <h2>Upcoming Reservations</h2>
            <a mat-button routerLink="/reservations/new">+ Book Slot</a>
          </div>

          @if (data.upcomingReservations.length === 0) {
            <app-empty-state
              icon="calendar_today"
              title="No upcoming bookings"
              message="All upcoming active reservations will appear here."
            />
          } @else {
            <div class="table-scroll">
              <table class="mini-table">
                <thead>
                  <tr>
                    <th>Date &amp; Time</th>
                    <th>Guest</th>
                    <th>Table</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  @for (res of data.upcomingReservations; track res.reservationId) {
                    <tr>
                      <td>
                        <div class="fw-600">{{ res.reservationDate }}</div>
                        <div class="muted">{{ res.startTime.slice(0, 5) }} - {{ res.endTime.slice(0, 5) }}</div>
                      </td>
                      <td>
                        <div class="fw-600">{{ res.customerName }}</div>
                        <div class="muted">{{ res.guestCount }} guests</div>
                      </td>
                      <td>{{ res.tableNumber }}</td>
                      <td><app-status-badge [value]="res.status" /></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </section>
    }
  `,
  styles: `
    .kpi-grid { margin-bottom: 20px; }
    .middle-grid { margin-bottom: 20px; }
    .kpi-card { padding: 18px 20px; }
    .kpi-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }
    .kpi-label {
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--rms-muted);
    }
    .kpi-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: grid;
      place-items: center;
    }
    .kpi-icon.orange { background: rgba(234, 88, 12, 0.14); color: #ea580c; }
    .kpi-icon.green  { background: rgba(22, 163, 74, 0.14); color: #16a34a; }
    .kpi-icon.blue   { background: rgba(37, 99, 235, 0.14); color: #2563eb; }
    .kpi-icon.purple { background: rgba(147, 51, 234, 0.14); color: #9333ea; }
    .kpi-value {
      font-size: 2rem;
      font-weight: 700;
      line-height: 1.1;
      color: var(--rms-text);
    }
    .kpi-total {
      font-size: 1rem;
      font-weight: 500;
      color: var(--rms-muted);
    }
    .kpi-sub {
      margin-top: 8px;
      font-size: 0.82rem;
      color: var(--rms-muted);
    }
    .kpi-link {
      color: var(--rms-brand);
      text-decoration: none;
      font-weight: 500;
    }
    .panel {
      padding: 20px;
    }
    .panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    .panel-header h2 {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 600;
    }
    .stacked-bar {
      display: flex;
      height: 14px;
      border-radius: 999px;
      overflow: hidden;
      background: var(--rms-surface-alt);
      margin-bottom: 18px;
    }
    .stacked-segment {
      height: 100%;
      transition: width 0.3s ease;
    }
    .occupancy-rows {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .occ-label-row {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
      margin-bottom: 4px;
    }
    .occ-label {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 500;
    }
    .occ-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
    }
    .occ-count {
      color: var(--rms-muted);
      font-weight: 600;
    }
    .status-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 12px;
    }
    .status-tile {
      padding: 14px;
      border-radius: 12px;
      background: var(--rms-surface-alt);
      display: flex;
      flex-direction: column;
      gap: 10px;
      align-items: flex-start;
    }
    .status-num {
      font-size: 1.5rem;
      font-weight: 700;
    }
    .res-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .res-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 12px 14px;
      border-radius: 10px;
      border: 1px solid var(--rms-border);
    }
    .res-main {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .res-time {
      font-weight: 700;
      font-size: 0.85rem;
      padding: 6px 10px;
      border-radius: 8px;
      background: var(--rms-brand-soft);
      color: var(--rms-brand);
      white-space: nowrap;
    }
    .res-customer {
      font-weight: 600;
      font-size: 0.92rem;
    }
    .res-code {
      font-size: 0.75rem;
      color: var(--rms-muted);
      margin-left: 6px;
      font-weight: 400;
    }
    .res-meta {
      font-size: 0.82rem;
      color: var(--rms-muted);
    }
    .res-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .table-scroll { overflow-x: auto; }
    .mini-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.87rem;
    }
    .mini-table th, .mini-table td {
      text-align: left;
      padding: 10px 8px;
      border-bottom: 1px solid var(--rms-border);
    }
    .mini-table th {
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--rms-muted);
    }
    .fw-600 { font-weight: 600; }
    .muted { font-size: 0.78rem; color: var(--rms-muted); }
  `,
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly reservationService = inject(ReservationService);
  private readonly notification = inject(NotificationService);

  readonly summary = signal<DashboardSummary | null>(null);
  readonly loading = signal(true);

  readonly occupancyBars = computed(() => {
    const occ = this.summary()?.tableOccupancy;
    if (!occ) return [];
    const total = occ.totalTables || 1;
    return [
      { label: 'Available', count: occ.available, percent: (occ.available / total) * 100, color: '#16a34a' },
      { label: 'Reserved', count: occ.reserved, percent: (occ.reserved / total) * 100, color: '#2563eb' },
      { label: 'Occupied', count: occ.occupied, percent: (occ.occupied / total) * 100, color: '#d97706' },
      { label: 'Inactive', count: occ.inactive, percent: (occ.inactive / total) * 100, color: '#64748b' },
    ];
  });

  readonly statusBreakdown = computed(() => {
    const map = this.summary()?.byStatusCounts ?? {};
    return ['BOOKED', 'CHECKED_IN', 'COMPLETED', 'CANCELLED', 'NO_SHOW'].map((status) => ({
      status,
      count: map[status] ?? 0,
    }));
  });

  ngOnInit(): void {
    this.loadSummary();
  }

  loadSummary(): void {
    this.loading.set(true);
    this.dashboardService.getSummary().subscribe({
      next: (data) => {
        this.summary.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  quickCheckIn(res: Reservation): void {
    this.reservationService.checkIn(res.reservationId).subscribe({
      next: () => {
        this.notification.success(`Checked in ${res.customerName} at Table ${res.tableNumber}`);
        this.loadSummary();
      },
    });
  }

  quickComplete(res: Reservation): void {
    this.reservationService.complete(res.reservationId).subscribe({
      next: () => {
        this.notification.success(`Completed reservation ${res.reservationCode}`);
        this.loadSummary();
      },
    });
  }
}
