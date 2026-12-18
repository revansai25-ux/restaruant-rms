import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatStepperModule } from '@angular/material/stepper';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Customer, DiningTable, Reservation } from '../../core/models/api.models';
import { NotificationService } from '../../core/services/notification.service';
import { CustomerService, ReservationService } from '../../core/services/rms.services';
import {
  applyBackendFieldErrors,
  endAfterStartValidator,
  notPastDateValidator,
  todayIsoDate,
} from '../../core/utils/form-validators';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { CustomerFormDialogComponent } from '../customers/customer-form-dialog.component';

@Component({
  selector: 'app-reservation-wizard',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatStepperModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    LoadingSpinnerComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-page-header
      [title]="editId() ? 'Edit Reservation' : 'New Table Reservation'"
      subtitle="Follow the guided steps to check real-time table availability and confirm your booking"
      icon="event_available"
    >
      <a mat-stroked-button routerLink="/reservations">
        <mat-icon>arrow_back</mat-icon>
        Back to Reservations
      </a>
    </app-page-header>

    @if (initialLoading()) {
      <app-loading-spinner message="Loading booking wizard..." />
    } @else {
      <div class="rms-card wizard-card">
        @if (serverError()) {
          <div class="error-banner">
            <mat-icon>error_outline</mat-icon>
            <span>{{ serverError() }}</span>
          </div>
        }

        <mat-stepper [linear]="!editId()" #stepper>
          <!-- STEP 1: PICK CUSTOMER -->
          <mat-step [stepControl]="customerStepForm" label="1. Customer">
            <form [formGroup]="customerStepForm" class="step-body">
              <div class="step-head">
                <h3>Select Existing Customer or Register a New Diner</h3>
                <button mat-stroked-button type="button" color="primary" (click)="quickRegisterCustomer()">
                  <mat-icon>person_add</mat-icon>
                  Quick Register Customer
                </button>
              </div>

              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Customer</mat-label>
                <mat-select formControlName="customerId">
                  @for (c of customers(); track c.customerId) {
                    <mat-option [value]="c.customerId">
                      {{ c.customerName }} &mdash; {{ c.phone }}
                      @if (c.email) { ({{ c.email }}) }
                    </mat-option>
                  }
                </mat-select>
                @if (customerStepForm.controls.customerId.hasError('required')) {
                  <mat-error>Please select a customer</mat-error>
                }
              </mat-form-field>

              @if (selectedCustomer(); as sc) {
                <div class="info-pill">
                  <mat-icon>person</mat-icon>
                  <div>
                    <strong>{{ sc.customerName }}</strong> &middot; {{ sc.phone }}
                    @if (sc.notes) {
                      <div class="muted">Note: {{ sc.notes }}</div>
                    }
                  </div>
                </div>
              }

              <div class="step-actions">
                <button
                  mat-flat-button
                  color="primary"
                  matStepperNext
                  type="button"
                  [disabled]="customerStepForm.invalid"
                >
                  Next: Date &amp; Time
                </button>
              </div>
            </form>
          </mat-step>

          <!-- STEP 2: DATE, TIME & GUESTS -->
          <mat-step [stepControl]="slotStepForm" label="2. Date, Time & Guests">
            <form [formGroup]="slotStepForm" class="step-body">
              <h3>Choose Reservation Date, Time Slot &amp; Party Size</h3>

              <div class="rms-grid-2">
                <mat-form-field appearance="outline">
                  <mat-label>Reservation Date</mat-label>
                  <input matInput type="date" [min]="today" formControlName="reservationDate" />
                  @if (slotStepForm.controls.reservationDate.hasError('required')) {
                    <mat-error>Date is required</mat-error>
                  } @else if (slotStepForm.controls.reservationDate.hasError('pastDate')) {
                    <mat-error>Reservation date cannot be in the past</mat-error>
                  } @else if (slotStepForm.controls.reservationDate.hasError('serverError')) {
                    <mat-error>{{ slotStepForm.controls.reservationDate.getError('serverError') }}</mat-error>
                  }
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Number of Guests (1-20)</mat-label>
                  <input matInput type="number" min="1" max="20" formControlName="guestCount" />
                  @if (slotStepForm.controls.guestCount.hasError('required')) {
                    <mat-error>Guest count is required</mat-error>
                  } @else if (slotStepForm.controls.guestCount.hasError('min')) {
                    <mat-error>At least 1 guest required</mat-error>
                  } @else if (slotStepForm.controls.guestCount.hasError('max')) {
                    <mat-error>Maximum 20 guests per table</mat-error>
                  } @else if (slotStepForm.controls.guestCount.hasError('serverError')) {
                    <mat-error>{{ slotStepForm.controls.guestCount.getError('serverError') }}</mat-error>
                  }
                </mat-form-field>
              </div>

              <div class="rms-grid-2">
                <mat-form-field appearance="outline">
                  <mat-label>Start Time</mat-label>
                  <input matInput type="time" formControlName="startTime" />
                  @if (slotStepForm.controls.startTime.hasError('required')) {
                    <mat-error>Start time is required</mat-error>
                  }
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>End Time</mat-label>
                  <input matInput type="time" formControlName="endTime" />
                  @if (slotStepForm.controls.endTime.hasError('required')) {
                    <mat-error>End time is required</mat-error>
                  } @else if (slotStepForm.controls.endTime.hasError('serverError')) {
                    <mat-error>{{ slotStepForm.controls.endTime.getError('serverError') }}</mat-error>
                  }
                </mat-form-field>
              </div>

              @if (slotStepForm.hasError('endBeforeStart')) {
                <div class="inline-warn">End time must be strictly after start time.</div>
              }

              <div class="step-actions">
                <button mat-button matStepperPrevious type="button">Back</button>
                <button
                  mat-flat-button
                  color="primary"
                  type="button"
                  [disabled]="slotStepForm.invalid || checkingAvailability()"
                  (click)="checkAvailabilityAndAdvance(stepper)"
                >
                  <mat-icon>search</mat-icon>
                  {{ checkingAvailability() ? 'Checking...' : 'Check Availability' }}
                </button>
              </div>
            </form>
          </mat-step>

          <!-- STEP 3: CHOOSE TABLE -->
          <mat-step [stepControl]="tableStepForm" label="3. Select Table">
            <form [formGroup]="tableStepForm" class="step-body">
              <div class="step-head">
                <div>
                  <h3>Available Tables for {{ slotStepForm.controls.guestCount.value }} Guests</h3>
                  <p class="muted">
                    Showing active, non-overlapping tables on
                    <strong>{{ slotStepForm.controls.reservationDate.value }}</strong>
                    ({{ slotStepForm.controls.startTime.value }} &ndash; {{ slotStepForm.controls.endTime.value }})
                  </p>
                </div>
                <button mat-stroked-button type="button" (click)="runAvailabilityLookup()">
                  <mat-icon>refresh</mat-icon>
                  Re-check
                </button>
              </div>

              @if (checkingAvailability()) {
                <app-loading-spinner message="Finding open tables..." />
              } @else if (availableTables().length === 0) {
                <app-empty-state
                  icon="event_busy"
                  title="No tables available for this slot"
                  message="All tables of sufficient capacity are booked or inactive during this window. Go back to choose another time or guest count."
                />
              } @else {
                <div class="table-choices">
                  @for (t of availableTables(); track t.tableId) {
                    <button
                      type="button"
                      class="table-choice"
                      [class.selected]="tableStepForm.controls.tableId.value === t.tableId"
                      (click)="selectTable(t.tableId)"
                    >
                      <div class="choice-top">
                        <span class="choice-num">{{ t.tableNumber }}</span>
                        <app-status-badge [value]="t.tableStatus" />
                      </div>
                      <div class="choice-meta">
                        <span>Seats {{ t.seatingCapacity }}</span>
                        <span>&middot;</span>
                        <span>{{ t.sectionName }}</span>
                      </div>
                    </button>
                  }
                </div>
              }

              <div class="step-actions">
                <button mat-button matStepperPrevious type="button">Back</button>
                <button
                  mat-flat-button
                  color="primary"
                  matStepperNext
                  type="button"
                  [disabled]="tableStepForm.invalid"
                >
                  Next: Review &amp; Confirm
                </button>
              </div>
            </form>
          </mat-step>

          <!-- STEP 4: CONFIRM -->
          <mat-step label="4. Confirm">
            <form [formGroup]="confirmStepForm" (ngSubmit)="confirmBooking()" class="step-body">
              <h3>Review Reservation Summary</h3>

              <div class="summary-box">
                <div class="sum-row">
                  <span>Customer</span>
                  <strong>{{ selectedCustomer()?.customerName }} ({{ selectedCustomer()?.phone }})</strong>
                </div>
                <div class="sum-row">
                  <span>Date</span>
                  <strong>{{ slotStepForm.controls.reservationDate.value }}</strong>
                </div>
                <div class="sum-row">
                  <span>Time Window</span>
                  <strong>{{ slotStepForm.controls.startTime.value }} &ndash; {{ slotStepForm.controls.endTime.value }}</strong>
                </div>
                <div class="sum-row">
                  <span>Party Size</span>
                  <strong>{{ slotStepForm.controls.guestCount.value }} guests</strong>
                </div>
                <div class="sum-row">
                  <span>Dining Table</span>
                  <strong>
                    {{ selectedTable()?.tableNumber }}
                    ({{ selectedTable()?.sectionName }}, seats {{ selectedTable()?.seatingCapacity }})
                  </strong>
                </div>
              </div>

              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Special Requests (Optional)</mat-label>
                <textarea
                  matInput
                  rows="3"
                  formControlName="specialRequest"
                  placeholder="Anniversary note, high chair, allergy instructions..."
                ></textarea>
              </mat-form-field>

              <div class="step-actions">
                <button mat-button matStepperPrevious type="button">Back</button>
                <button
                  mat-flat-button
                  color="primary"
                  type="submit"
                  [disabled]="saving() || customerStepForm.invalid || slotStepForm.invalid || tableStepForm.invalid"
                >
                  <mat-icon>check_circle</mat-icon>
                  {{ saving() ? 'Submitting...' : (editId() ? 'Save Changes' : 'Confirm Reservation') }}
                </button>
              </div>
            </form>
          </mat-step>
        </mat-stepper>
      </div>
    }
  `,
  styles: `
    .wizard-card { padding: 16px 20px 24px; }
    .step-body {
      padding: 16px 4px 8px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .step-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }
    .step-body h3 { margin: 0; font-size: 1.05rem; font-weight: 600; }
    .step-actions {
      display: flex;
      gap: 10px;
      justify-content: flex-end;
      padding-top: 12px;
      border-top: 1px solid var(--rms-border);
    }
    .error-banner {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      margin-bottom: 12px;
      border-radius: 10px;
      background: rgba(220, 38, 38, 0.12);
      color: #b91c1c;
      font-size: 0.9rem;
      font-weight: 500;
    }
    .inline-warn {
      color: #dc2626;
      font-size: 0.85rem;
      font-weight: 500;
    }
    .info-pill {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 10px;
      background: var(--rms-surface-alt);
    }
    .info-pill mat-icon { color: var(--rms-brand); }
    .muted { margin: 2px 0 0; color: var(--rms-muted); font-size: 0.85rem; }
    .table-choices {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 12px;
    }
    .table-choice {
      text-align: left;
      padding: 14px;
      border-radius: 12px;
      border: 2px solid var(--rms-border);
      background: var(--rms-surface);
      color: var(--rms-text);
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .table-choice:hover { border-color: var(--rms-brand); }
    .table-choice.selected {
      border-color: var(--rms-brand);
      background: var(--rms-brand-soft);
    }
    .choice-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }
    .choice-num { font-size: 1.15rem; font-weight: 700; }
    .choice-meta {
      display: flex;
      gap: 6px;
      font-size: 0.85rem;
      color: var(--rms-muted);
    }
    .summary-box {
      border: 1px solid var(--rms-border);
      border-radius: 12px;
      padding: 16px;
      background: var(--rms-surface-alt);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .sum-row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      font-size: 0.92rem;
    }
    .sum-row span { color: var(--rms-muted); }
  `,
})
export class ReservationWizardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly customerService = inject(CustomerService);
  private readonly reservationService = inject(ReservationService);
  private readonly notification = inject(NotificationService);

  readonly today = todayIsoDate();
  readonly editId = signal<number | null>(null);
  readonly editingReservation = signal<Reservation | null>(null);
  readonly initialLoading = signal(true);
  readonly checkingAvailability = signal(false);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly customers = signal<Customer[]>([]);
  readonly availableTables = signal<DiningTable[]>([]);

  readonly customerStepForm = this.fb.nonNullable.group({
    customerId: [0, [Validators.required, Validators.min(1)]],
  });

  readonly slotStepForm = this.fb.nonNullable.group(
    {
      reservationDate: [this.today, [Validators.required, notPastDateValidator()]],
      startTime: ['19:00', [Validators.required]],
      endTime: ['20:30', [Validators.required]],
      guestCount: [2, [Validators.required, Validators.min(1), Validators.max(20)]],
    },
    { validators: [endAfterStartValidator('startTime', 'endTime')] }
  );

  readonly tableStepForm = this.fb.nonNullable.group({
    tableId: [0, [Validators.required, Validators.min(1)]],
  });

  readonly confirmStepForm = this.fb.nonNullable.group({
    specialRequest: ['', [Validators.maxLength(500)]],
  });

  readonly selectedCustomer = computed(() => {
    const id = this.customerStepForm.controls.customerId.value;
    return this.customers().find((c) => c.customerId === id) ?? null;
  });

  readonly selectedTable = computed(() => {
    const id = this.tableStepForm.controls.tableId.value;
    return this.availableTables().find((t) => t.tableId === id) ?? null;
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const preCustomerId = Number(this.route.snapshot.queryParamMap.get('customerId'));
    const preDate = this.route.snapshot.queryParamMap.get('date');

    if (preDate && preDate >= this.today) {
      this.slotStepForm.controls.reservationDate.setValue(preDate);
    }

    this.customerService.list({ page: 0, size: 200, sort: 'customerName,asc' }).subscribe({
      next: (res) => {
        this.customers.set(res.content);
        if (preCustomerId > 0) {
          this.customerStepForm.controls.customerId.setValue(preCustomerId);
        }

        if (idParam) {
          const id = Number(idParam);
          this.editId.set(id);
          this.loadExistingReservation(id);
        } else {
          this.initialLoading.set(false);
        }
      },
      error: () => this.initialLoading.set(false),
    });
  }

  private loadExistingReservation(id: number): void {
    this.reservationService.getById(id).subscribe({
      next: (r) => {
        this.editingReservation.set(r);
        this.customerStepForm.controls.customerId.setValue(r.customerId);
        this.slotStepForm.patchValue({
          reservationDate: r.reservationDate,
          startTime: r.startTime.slice(0, 5),
          endTime: r.endTime.slice(0, 5),
          guestCount: r.guestCount,
        });
        this.tableStepForm.controls.tableId.setValue(r.tableId);
        this.confirmStepForm.controls.specialRequest.setValue(r.specialRequest ?? '');
        this.initialLoading.set(false);
        this.runAvailabilityLookup();
      },
      error: () => {
        this.initialLoading.set(false);
        this.router.navigate(['/reservations']);
      },
    });
  }

  quickRegisterCustomer(): void {
    const ref = this.dialog.open(CustomerFormDialogComponent, { data: null });
    ref.afterClosed().subscribe((created: Customer | undefined) => {
      if (created) {
        this.customers.update((list) => [created, ...list]);
        this.customerStepForm.controls.customerId.setValue(created.customerId);
        this.notification.success(`Customer '${created.customerName}' registered and selected`);
      }
    });
  }

  checkAvailabilityAndAdvance(stepper: { next: () => void }): void {
    if (this.slotStepForm.invalid) return;
    this.runAvailabilityLookup(() => stepper.next());
  }

  runAvailabilityLookup(onSuccess?: () => void): void {
    const v = this.slotStepForm.getRawValue();
    this.checkingAvailability.set(true);
    this.serverError.set(null);

    this.reservationService
      .checkAvailability({
        date: v.reservationDate,
        startTime: this.toSeconds(v.startTime),
        endTime: this.toSeconds(v.endTime),
        guests: Number(v.guestCount),
        excludeReservationId: this.editId(),
      })
      .subscribe({
        next: (tables) => {
          this.availableTables.set(tables);
          const currentSelection = this.tableStepForm.controls.tableId.value;
          if (!tables.some((t) => t.tableId === currentSelection)) {
            this.tableStepForm.controls.tableId.setValue(tables[0]?.tableId ?? 0);
          }
          this.checkingAvailability.set(false);
          onSuccess?.();
        },
        error: (err) => {
          this.checkingAvailability.set(false);
          this.serverError.set(applyBackendFieldErrors(this.slotStepForm, err));
        },
      });
  }

  selectTable(tableId: number): void {
    this.tableStepForm.controls.tableId.setValue(tableId);
  }

  confirmBooking(): void {
    if (this.customerStepForm.invalid || this.slotStepForm.invalid || this.tableStepForm.invalid) {
      return;
    }
    this.saving.set(true);
    this.serverError.set(null);

    const slot = this.slotStepForm.getRawValue();
    const payload = {
      customerId: Number(this.customerStepForm.controls.customerId.value),
      tableId: Number(this.tableStepForm.controls.tableId.value),
      reservationDate: slot.reservationDate,
      startTime: this.toSeconds(slot.startTime),
      endTime: this.toSeconds(slot.endTime),
      guestCount: Number(slot.guestCount),
      status: this.editingReservation()?.status,
      specialRequest: this.confirmStepForm.controls.specialRequest.value.trim() || null,
    };

    const id = this.editId();
    const req$ = id
      ? this.reservationService.update(id, payload)
      : this.reservationService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.notification.success(
          id
            ? `Updated reservation ${saved.reservationCode}`
            : `Confirmed booking ${saved.reservationCode} at Table ${saved.tableNumber}`
        );
        this.router.navigate(['/reservations']);
      },
      error: (err) => {
        this.saving.set(false);
        applyBackendFieldErrors(this.slotStepForm, err);
        this.serverError.set(applyBackendFieldErrors(this.tableStepForm, err));
      },
    });
  }

  private toSeconds(hhmm: string): string {
    return hhmm.length === 5 ? `${hhmm}:00` : hhmm;
  }
}
