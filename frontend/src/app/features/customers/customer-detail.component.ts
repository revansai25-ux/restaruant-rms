import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Customer, Reservation } from '../../core/models/api.models';
import { NotificationService } from '../../core/services/notification.service';
import { CustomerService } from '../../core/services/rms.services';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { CustomerFormDialogComponent } from './customer-form-dialog.component';

@Component({
  selector: 'app-customer-detail',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    LoadingSpinnerComponent,
    EmptyStateComponent,
  ],
  template: `
    @if (customer(); as c) {
      <app-page-header
        [title]="c.customerName"
        subtitle="Customer profile and full table reservation history"
        icon="person"
      >
        <a mat-stroked-button routerLink="/customers">
          <mat-icon>arrow_back</mat-icon>
          Back to Directory
        </a>
        <button mat-stroked-button (click)="editCustomer(c)">
          <mat-icon>edit</mat-icon>
          Edit Profile
        </button>
        <a
          mat-flat-button
          color="primary"
          routerLink="/reservations/new"
          [queryParams]="{ customerId: c.customerId }"
        >
          <mat-icon>event_available</mat-icon>
          Book Table
        </a>
      </app-page-header>

      <div class="detail-layout">
        <div class="rms-card profile-card">
          <h2>Contact Details</h2>
          <div class="info-row">
            <mat-icon>phone</mat-icon>
            <div>
              <div class="lbl">Phone</div>
              <div class="val mono">{{ c.phone }}</div>
            </div>
          </div>
          <div class="info-row">
            <mat-icon>email</mat-icon>
            <div>
              <div class="lbl">Email</div>
              <div class="val">{{ c.email || 'Not provided' }}</div>
            </div>
          </div>
          <div class="info-row">
            <mat-icon>sticky_note_2</mat-icon>
            <div>
              <div class="lbl">Dietary &amp; Seating Notes</div>
              <div class="val">{{ c.notes || 'No notes recorded' }}</div>
            </div>
          </div>
        </div>

        <div class="rms-card history-card">
          <div class="history-header">
            <h2>Reservation History ({{ reservations().length }})</h2>
          </div>

          @if (loadingHistory()) {
            <app-loading-spinner message="Loading reservation history..." />
          } @else if (reservations().length === 0) {
            <app-empty-state
              icon="event_note"
              title="No reservations yet"
              message="This customer has not booked any tables yet."
            />
          } @else {
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Date &amp; Time</th>
                    <th>Table</th>
                    <th>Guests</th>
                    <th>Status</th>
                    <th>Special Request</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of reservations(); track r.reservationId) {
                    <tr>
                      <td class="mono">{{ r.reservationCode }}</td>
                      <td>
                        <div class="fw-600">{{ r.reservationDate }}</div>
                        <div class="muted">{{ r.startTime.slice(0, 5) }} - {{ r.endTime.slice(0, 5) }}</div>
                      </td>
                      <td>{{ r.tableNumber }} ({{ r.tableSection }})</td>
                      <td>{{ r.guestCount }}</td>
                      <td><app-status-badge [value]="r.status" /></td>
                      <td class="muted">{{ r.specialRequest || '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </div>
    }
  `,
  styles: `
    .detail-layout {
      display: grid;
      grid-template-columns: 320px 1fr;
      gap: 20px;
      align-items: start;
    }
    @media (max-width: 960px) {
      .detail-layout { grid-template-columns: 1fr; }
    }
    .profile-card { padding: 20px; }
    .profile-card h2, .history-header h2 {
      margin: 0 0 16px;
      font-size: 1.05rem;
      font-weight: 600;
    }
    .info-row {
      display: flex;
      gap: 12px;
      padding: 12px 0;
      border-bottom: 1px solid var(--rms-border);
    }
    .info-row:last-child { border-bottom: none; }
    .info-row mat-icon { color: var(--rms-brand); margin-top: 2px; }
    .lbl { font-size: 0.78rem; color: var(--rms-muted); }
    .val { font-weight: 500; margin-top: 2px; }
    .mono { font-family: monospace; }
    .history-card { overflow: hidden; }
    .history-header { padding: 18px 20px 0; }
    .table-wrap { overflow-x: auto; }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.88rem;
    }
    .data-table th, .data-table td {
      padding: 12px 16px;
      text-align: left;
      border-bottom: 1px solid var(--rms-border);
    }
    .data-table th {
      font-size: 0.76rem;
      text-transform: uppercase;
      color: var(--rms-muted);
      background: var(--rms-surface-alt);
    }
    .fw-600 { font-weight: 600; }
    .muted { color: var(--rms-muted); font-size: 0.82rem; }
  `,
})
export class CustomerDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly customerService = inject(CustomerService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);

  readonly customer = signal<Customer | null>(null);
  readonly reservations = signal<Reservation[]>([]);
  readonly loadingHistory = signal(true);

  ngOnInit(): void {
    const resolved = this.route.snapshot.data['customer'] as Customer | null;
    if (resolved) {
      this.customer.set(resolved);
      this.loadHistory(resolved.customerId);
    }
  }

  loadHistory(customerId: number): void {
    this.loadingHistory.set(true);
    this.customerService.getReservations(customerId).subscribe({
      next: (list) => {
        this.reservations.set(list);
        this.loadingHistory.set(false);
      },
      error: () => this.loadingHistory.set(false),
    });
  }

  editCustomer(c: Customer): void {
    const ref = this.dialog.open(CustomerFormDialogComponent, { data: c });
    ref.afterClosed().subscribe((updated: Customer | undefined) => {
      if (updated) {
        this.customer.set(updated);
        this.notification.success('Customer profile updated');
      }
    });
  }
}
