import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { Customer } from '../../core/models/api.models';
import { NotificationService } from '../../core/services/notification.service';
import { CustomerService } from '../../core/services/rms.services';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { DataTableToolbarComponent, SortOption } from '../../shared/components/data-table-toolbar.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { CustomerFormDialogComponent } from './customer-form-dialog.component';

@Component({
  selector: 'app-customers-page',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatPaginatorModule,
    MatTooltipModule,
    PageHeaderComponent,
    DataTableToolbarComponent,
    LoadingSpinnerComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-page-header
      title="Customer Directory"
      subtitle="Register diners, look up contact info, and inspect reservation histories"
      icon="people"
    >
      <button mat-flat-button color="primary" (click)="openCustomerDialog()">
        <mat-icon>person_add</mat-icon>
        Register Customer
      </button>
    </app-page-header>

    <div class="rms-card">
      <app-data-table-toolbar
        [search]="search()"
        searchPlaceholder="Search by name, phone number, or email..."
        [sort]="sort()"
        [sortOptions]="sortOptions"
        (searchChange)="onSearch($event)"
        (sortChange)="onSort($event)"
      />

      @if (loading()) {
        <app-loading-spinner message="Loading customers..." />
      } @else if (customers().length === 0) {
        <app-empty-state
          icon="people_outline"
          title="No customers found"
          message="Register your first customer or try another search term."
        >
          <button mat-flat-button color="primary" (click)="openCustomerDialog()">Register Customer</button>
        </app-empty-state>
      } @else {
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Notes</th>
                <th class="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (c of customers(); track c.customerId) {
                <tr>
                  <td>
                    <a [routerLink]="['/customers', c.customerId]" class="customer-link">
                      {{ c.customerName }}
                    </a>
                  </td>
                  <td class="mono">{{ c.phone }}</td>
                  <td>{{ c.email || '—' }}</td>
                  <td class="muted-cell">{{ c.notes || '—' }}</td>
                  <td class="right actions-cell">
                    <a
                      mat-icon-button
                      [routerLink]="['/customers', c.customerId]"
                      matTooltip="View profile & reservation history"
                    >
                      <mat-icon>history</mat-icon>
                    </a>
                    <button mat-icon-button matTooltip="Edit customer" (click)="openCustomerDialog(c)">
                      <mat-icon>edit</mat-icon>
                    </button>
                    <button mat-icon-button color="warn" matTooltip="Delete customer" (click)="deleteCustomer(c)">
                      <mat-icon>delete</mat-icon>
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
  `,
  styles: `
    .table-wrap { overflow-x: auto; }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.9rem;
    }
    .data-table th, .data-table td {
      padding: 13px 16px;
      text-align: left;
      border-bottom: 1px solid var(--rms-border);
    }
    .data-table th {
      font-size: 0.78rem;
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
    .customer-link:hover { text-decoration: underline; }
    .mono { font-family: monospace; }
    .muted-cell { color: var(--rms-muted); max-width: 320px; }
    .right { text-align: right !important; }
    .actions-cell { white-space: nowrap; }
  `,
})
export class CustomersPageComponent implements OnInit {
  private readonly customerService = inject(CustomerService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);

  readonly sortOptions: SortOption[] = [
    { label: 'Name (A-Z)', value: 'customerName,asc' },
    { label: 'Name (Z-A)', value: 'customerName,desc' },
    { label: 'Phone (Asc)', value: 'phone,asc' },
  ];

  readonly customers = signal<Customer[]>([]);
  readonly total = signal(0);
  readonly page = signal(0);
  readonly size = signal(10);
  readonly search = signal('');
  readonly sort = signal('customerName,asc');
  readonly loading = signal(false);

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.loading.set(true);
    this.customerService
      .list({
        q: this.search(),
        page: this.page(),
        size: this.size(),
        sort: this.sort(),
      })
      .subscribe({
        next: (res) => {
          this.customers.set(res.content);
          this.total.set(res.totalElements);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  onSearch(q: string): void {
    this.search.set(q);
    this.page.set(0);
    this.loadCustomers();
  }

  onSort(sort: string): void {
    this.sort.set(sort);
    this.loadCustomers();
  }

  onPage(event: PageEvent): void {
    this.page.set(event.pageIndex);
    this.size.set(event.pageSize);
    this.loadCustomers();
  }

  openCustomerDialog(customer?: Customer): void {
    const ref = this.dialog.open(CustomerFormDialogComponent, { data: customer ?? null });
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.notification.success(customer ? 'Customer updated' : 'Customer registered');
        this.loadCustomers();
      }
    });
  }

  deleteCustomer(customer: Customer): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete Customer',
        message: `Delete customer '${customer.customerName}'? Customers with future or existing reservations cannot be deleted.`,
        confirmLabel: 'Delete',
        tone: 'danger',
      },
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.customerService.delete(customer.customerId).subscribe({
        next: () => {
          this.notification.success(`Deleted '${customer.customerName}'`);
          this.loadCustomers();
        },
      });
    });
  }
}
