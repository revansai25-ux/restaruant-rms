# Business Rules Specification

All business rules for the **Restaurant Table Reservation and Menu Management System (RMS)** are enforced inside the Spring Boot **service layer** (`com.rms.service.impl.*`), validated by unit tests (`ReservationServiceImplTest`, `CatalogAndResourceServiceTest`), and backed by relational constraints in MySQL (`schema.sql`).

---

## Summary Matrix

| # | Rule Name | Enforced In | HTTP Status on Violation | Field / Mechanism |
|---|---|---|---|---|
| 1 | Non-Overlapping Table Reservations | `ReservationServiceImpl.create / update` | `409 Conflict` | `tableId` + JPQL interval overlap query |
| 2 | Seating Capacity Limit | `ReservationServiceImpl.create / update` | `422 Unprocessable Entity` | `guestCount <= table.seatingCapacity` |
| 3 | Valid Date & Time Window | `ReservationServiceImpl.create / update / findAvailableTables` | `422 Unprocessable Entity` | `reservationDate >= today`, `endTime > startTime` |
| 4 | Inactive Table Booking Block | `ReservationServiceImpl.create / update / findAvailableTables` | `422 Unprocessable Entity` | `tableStatus != INACTIVE` |
| 5 | Protected Deletion (Tables & Customers) | `DiningTableServiceImpl.delete`, `CustomerServiceImpl.delete` | `409 Conflict` | Future & historical reservation checks + `ON DELETE RESTRICT` |
| 6 | Menu Category Deletion & Visibility | `MenuCategoryServiceImpl.delete`, `MenuItemServiceImpl` | `409 Conflict` / `422 Unprocessable Entity` | Block delete if items exist; hide items when category inactive |
| 7 | Cancellation Frees Time Slot | `ReservationServiceImpl.cancel` | `200 OK` (or `422` if already completed/cancelled) | Excludes `CANCELLED` from overlap & availability queries |
| 8 | Same-Day Booked Check-In Only | `ReservationServiceImpl.checkIn` | `422 Unprocessable Entity` | `status == BOOKED` AND `reservationDate == today` |
| 9 | Global Uniqueness Constraints | All Services + MySQL `UNIQUE` constraints | `409 Conflict` | `categoryName`, `itemCode`, `tableNumber`, `phone`, `email`, `reservationCode` |
| 10 | Strict 5-Entity Single-Location Scope | Database & JPA Model | N/A | Only `MenuCategory`, `MenuItem`, `DiningTable`, `Customer`, `Reservation` |

---

## Detailed Rules

### Rule 1 — Non-Overlapping Table Time Intervals
- A dining table cannot hold two non-cancelled reservations on the same `reservationDate` whose intervals overlap.
- Overlap condition:
  ```text
  newStart < existingEnd AND newEnd > existingStart
  ```
- Back-to-back touching slots (e.g., `18:00–19:30` followed by `19:30–21:00`) are **permitted**.
- Applies on both **Create (`POST`)** and **Update (`PUT`)**. On update, the reservation being edited is excluded (`reservationId <> :excludeReservationId`) so rescheduling or adjusting guest count does not conflict with itself.
- Violating requests return **HTTP 409 Conflict** with a descriptive error message and `fieldErrors` targeting `tableId`.

### Rule 2 — Table Seating Capacity Enforcement
- `guestCount` must satisfy `1 <= guestCount <= diningTable.seatingCapacity`.
- If `guestCount > table.seatingCapacity`, the service rejects the booking with **HTTP 422 Unprocessable Entity** and a field error on `guestCount`.

### Rule 3 — Valid Reservation Date & Time Window
- `endTime` must be strictly after `startTime` (`endTime.isAfter(startTime)`).
- `reservationDate` cannot be in the past (`!reservationDate.isBefore(LocalDate.now())`).
- Enforced on reservation creation, non-cancelled updates, and availability lookup (`GET /api/reservations/availability`).
- Violations return **HTTP 422 Unprocessable Entity** (or **400 Bad Request** if required fields are missing or malformed).

### Rule 4 — Inactive Tables Cannot Be Booked
- Any table with `tableStatus = INACTIVE` is excluded from `/api/reservations/availability` and rejected with **HTTP 422 Unprocessable Entity** if targeted directly by a create or update request.

### Rule 5 — Safe Deletion & Deactivation Policy (Tables & Customers)
- A dining table or customer with **future non-cancelled reservations** (`reservationDate > today` OR `reservationDate == today AND endTime > now`) **cannot be deleted** (**HTTP 409 Conflict**).
- Furthermore, because foreign keys use `ON DELETE RESTRICT`, deleting a table or customer that has historical reservation records is also blocked with **HTTP 409 Conflict** to preserve reservation history integrity.
- **Recommended Workflow (Tables):** Instead of hard-deleting a table, call `PATCH /api/dining-tables/{id}/deactivate` (or click **Deactivate** in the UI) to transition `tableStatus -> INACTIVE`. Deactivated tables retain historical reservation integrity while being immediately blocked from new bookings.

### Rule 6 — Menu Category Deletion & Visibility
- Deleting a `MenuCategory` that contains one or more `MenuItem` records is blocked with **HTTP 409 Conflict** (enforced in `MenuCategoryServiceImpl.delete` and backed by `ON DELETE RESTRICT`).
- Instead, deactivate the category via `PATCH /api/menu-categories/{id}/deactivate` (`active = false`).
- Inactive categories **hide their items from standard menu selection** (`GET /api/menu-items` defaults to `includeInactiveCategories=false`). Administrators can optionally inspect hidden items with `includeInactiveCategories=true`.
- New menu items cannot be created under an inactive category, and items under an inactive category cannot be marked `AVAILABLE` (**HTTP 422**).

### Rule 7 — Cancellation Frees the Interval
- `PATCH /api/reservations/{id}/cancel` transitions an active reservation (`BOOKED` or `CHECKED_IN`) to `CANCELLED`.
- Cancelled reservations are ignored by both the overlap check and table availability query, immediately making the table bookable again for the same date and time window.
- If the table has no other `CHECKED_IN` reservation, its status resets to `AVAILABLE`.
- Already `CANCELLED` or `COMPLETED` reservations cannot be cancelled again (**HTTP 422**).

### Rule 8 — Check-In & Completion Lifecycle
- `PATCH /api/reservations/{id}/check-in` is permitted **only** when:
  1. `reservation.status == BOOKED`, AND
  2. `reservation.reservationDate == LocalDate.now()`.
- Upon check-in, `reservation.status` becomes `CHECKED_IN` and `diningTable.tableStatus` becomes `OCCUPIED`.
- `PATCH /api/reservations/{id}/complete` is permitted **only** for `CHECKED_IN` reservations; it transitions the reservation to `COMPLETED` and resets `diningTable.tableStatus` to `AVAILABLE` (unless another `CHECKED_IN` booking occupies it or the table is `INACTIVE`).

### Rule 9 — Unique Field Constraints
- The following fields are guaranteed unique at both the service layer (returning **HTTP 409 Conflict** with targeted `fieldErrors`) and the MySQL schema level:
  - `menu_category.category_name` (case-insensitive)
  - `menu_item.item_code` (normalized uppercase, case-insensitive)
  - `dining_table.table_number` (normalized uppercase, case-insensitive)
  - `customer.phone` (10-digit unique string)
  - `customer.email` (nullable; when present, case-insensitive unique; blank strings normalized to `NULL`)
  - `reservation.reservation_code` (auto-generated `RSV-YYYYMMDD-XXXX`)
