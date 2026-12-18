import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AvailabilityStatus,
  Customer,
  CustomerRequest,
  DashboardSummary,
  DietaryLabel,
  DiningTable,
  DiningTableRequest,
  MenuCategory,
  MenuCategoryRequest,
  MenuItem,
  MenuItemRequest,
  PageResponse,
  Reservation,
  ReservationRequest,
  ReservationStatus,
  TableStatus,
} from '../models/api.models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class MenuCategoryService {
  private readonly api = inject(ApiService);

  list(params?: { q?: string; activeOnly?: boolean; page?: number; size?: number; sort?: string }): Observable<PageResponse<MenuCategory>> {
    return this.api.get<PageResponse<MenuCategory>>('/menu-categories', params);
  }

  getById(id: number): Observable<MenuCategory> {
    return this.api.get<MenuCategory>(`/menu-categories/${id}`);
  }

  create(payload: MenuCategoryRequest): Observable<MenuCategory> {
    return this.api.post<MenuCategory>('/menu-categories', payload);
  }

  update(id: number, payload: MenuCategoryRequest): Observable<MenuCategory> {
    return this.api.put<MenuCategory>(`/menu-categories/${id}`, payload);
  }

  deactivate(id: number): Observable<MenuCategory> {
    return this.api.patch<MenuCategory>(`/menu-categories/${id}/deactivate`);
  }

  activate(id: number): Observable<MenuCategory> {
    return this.api.patch<MenuCategory>(`/menu-categories/${id}/activate`);
  }

  delete(id: number): Observable<void> {
    return this.api.delete(`/menu-categories/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class MenuItemService {
  private readonly api = inject(ApiService);

  list(params?: {
    q?: string;
    categoryId?: number | null;
    dietaryLabel?: DietaryLabel | null;
    availabilityStatus?: AvailabilityStatus | null;
    includeInactiveCategories?: boolean;
    page?: number;
    size?: number;
    sort?: string;
  }): Observable<PageResponse<MenuItem>> {
    return this.api.get<PageResponse<MenuItem>>('/menu-items', params);
  }

  getById(id: number): Observable<MenuItem> {
    return this.api.get<MenuItem>(`/menu-items/${id}`);
  }

  create(payload: MenuItemRequest): Observable<MenuItem> {
    return this.api.post<MenuItem>('/menu-items', payload);
  }

  update(id: number, payload: MenuItemRequest): Observable<MenuItem> {
    return this.api.put<MenuItem>(`/menu-items/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.api.delete(`/menu-items/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class DiningTableService {
  private readonly api = inject(ApiService);

  list(params?: {
    q?: string;
    status?: TableStatus | null;
    minCapacity?: number | null;
    page?: number;
    size?: number;
    sort?: string;
  }): Observable<PageResponse<DiningTable>> {
    return this.api.get<PageResponse<DiningTable>>('/dining-tables', params);
  }

  getById(id: number): Observable<DiningTable> {
    return this.api.get<DiningTable>(`/dining-tables/${id}`);
  }

  create(payload: DiningTableRequest): Observable<DiningTable> {
    return this.api.post<DiningTable>('/dining-tables', payload);
  }

  update(id: number, payload: DiningTableRequest): Observable<DiningTable> {
    return this.api.put<DiningTable>(`/dining-tables/${id}`, payload);
  }

  deactivate(id: number): Observable<DiningTable> {
    return this.api.patch<DiningTable>(`/dining-tables/${id}/deactivate`);
  }

  updateStatus(id: number, status: TableStatus): Observable<DiningTable> {
    return this.api.patch<DiningTable>(`/dining-tables/${id}/status`, null, { status });
  }

  delete(id: number): Observable<void> {
    return this.api.delete(`/dining-tables/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly api = inject(ApiService);

  list(params?: { q?: string; page?: number; size?: number; sort?: string }): Observable<PageResponse<Customer>> {
    return this.api.get<PageResponse<Customer>>('/customers', params);
  }

  getById(id: number): Observable<Customer> {
    return this.api.get<Customer>(`/customers/${id}`);
  }

  getReservations(id: number): Observable<Reservation[]> {
    return this.api.get<Reservation[]>(`/customers/${id}/reservations`);
  }

  create(payload: CustomerRequest): Observable<Customer> {
    return this.api.post<Customer>('/customers', payload);
  }

  update(id: number, payload: CustomerRequest): Observable<Customer> {
    return this.api.put<Customer>(`/customers/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.api.delete(`/customers/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly api = inject(ApiService);

  list(params?: {
    q?: string;
    date?: string | null;
    status?: ReservationStatus | null;
    tableId?: number | null;
    customerId?: number | null;
    page?: number;
    size?: number;
    sort?: string;
  }): Observable<PageResponse<Reservation>> {
    return this.api.get<PageResponse<Reservation>>('/reservations', params);
  }

  getById(id: number): Observable<Reservation> {
    return this.api.get<Reservation>(`/reservations/${id}`);
  }

  checkAvailability(params: {
    date: string;
    startTime: string;
    endTime: string;
    guests: number;
    excludeReservationId?: number | null;
  }): Observable<DiningTable[]> {
    return this.api.get<DiningTable[]>('/reservations/availability', params);
  }

  create(payload: ReservationRequest): Observable<Reservation> {
    return this.api.post<Reservation>('/reservations', payload);
  }

  update(id: number, payload: ReservationRequest): Observable<Reservation> {
    return this.api.put<Reservation>(`/reservations/${id}`, payload);
  }

  cancel(id: number): Observable<Reservation> {
    return this.api.patch<Reservation>(`/reservations/${id}/cancel`);
  }

  checkIn(id: number): Observable<Reservation> {
    return this.api.patch<Reservation>(`/reservations/${id}/check-in`);
  }

  complete(id: number): Observable<Reservation> {
    return this.api.patch<Reservation>(`/reservations/${id}/complete`);
  }

  delete(id: number): Observable<void> {
    return this.api.delete(`/reservations/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly api = inject(ApiService);

  getSummary(): Observable<DashboardSummary> {
    return this.api.get<DashboardSummary>('/dashboard/summary');
  }
}
