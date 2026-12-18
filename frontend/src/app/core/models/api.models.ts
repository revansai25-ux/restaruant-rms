export type DietaryLabel = 'VEG' | 'NON_VEG' | 'VEGAN' | 'GLUTEN_FREE' | 'NONE';
export type AvailabilityStatus = 'AVAILABLE' | 'UNAVAILABLE';
export type TableStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'INACTIVE';
export type ReservationStatus = 'BOOKED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface FieldErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors: FieldErrorDetail[];
}

export interface MenuCategory {
  categoryId: number;
  categoryName: string;
  description: string | null;
  active: boolean;
  itemCount: number;
}

export interface MenuCategoryRequest {
  categoryName: string;
  description: string | null;
  active: boolean;
}

export interface MenuItem {
  menuItemId: number;
  itemCode: string;
  itemName: string;
  categoryId: number;
  categoryName: string;
  categoryActive: boolean;
  price: number;
  dietaryLabel: DietaryLabel;
  availabilityStatus: AvailabilityStatus;
}

export interface MenuItemRequest {
  itemCode: string;
  itemName: string;
  categoryId: number;
  price: number;
  dietaryLabel: DietaryLabel;
  availabilityStatus: AvailabilityStatus;
}

export interface DiningTable {
  tableId: number;
  tableNumber: string;
  seatingCapacity: number;
  sectionName: string;
  tableStatus: TableStatus;
}

export interface DiningTableRequest {
  tableNumber: string;
  seatingCapacity: number;
  sectionName: string;
  tableStatus: TableStatus;
}

export interface Customer {
  customerId: number;
  customerName: string;
  phone: string;
  email: string | null;
  notes: string | null;
}

export interface CustomerRequest {
  customerName: string;
  phone: string;
  email: string | null;
  notes: string | null;
}

export interface Reservation {
  reservationId: number;
  reservationCode: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  tableId: number;
  tableNumber: string;
  tableSection: string;
  tableCapacity: number;
  reservationDate: string;
  startTime: string;
  endTime: string;
  guestCount: number;
  status: ReservationStatus;
  specialRequest: string | null;
}

export interface ReservationRequest {
  customerId: number;
  tableId: number;
  reservationDate: string;
  startTime: string;
  endTime: string;
  guestCount: number;
  status?: ReservationStatus;
  specialRequest: string | null;
}

export interface TableOccupancy {
  totalTables: number;
  available: number;
  reserved: number;
  occupied: number;
  inactive: number;
}

export interface DashboardSummary {
  todayReservationCount: number;
  byStatusCounts: Record<string, number>;
  tableOccupancy: TableOccupancy;
  todayReservations: Reservation[];
  upcomingReservations: Reservation[];
  totalCustomers: number;
  totalMenuItems: number;
  availableMenuItems: number;
  totalCategories: number;
}
