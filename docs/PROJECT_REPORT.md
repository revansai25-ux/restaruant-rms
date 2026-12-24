# Restaurant Table Reservation and Menu Management System

**Domain:** Food Service / Hospitality  
**GitHub Repository:** https://github.com/revansai25-ux/restaruant-rms

---

## 1. Student and Project Details

| Field | Student to Complete |
|---|---|
| **Group / Team / Batch Name** | `[Enter Group/Team/Batch name]` |
| **Student Name** | `[Enter full name]` |
| **Student ID / Register Number** | `[Enter ID]` |
| **Project Title** | 10. Restaurant Table Reservation and Menu Management System |
| **Course / Lab / Batch** | `[Enter details]` |
| **Submission Date** | `[DD-MM-YYYY]` |

---

## 2. Problem Statement and Proposed Solution

### Problem Statement
Single-location restaurants frequently manage table reservations, guest details, and daily menu availability using phone logs, spreadsheets, and paper diaries. Without a centralized operational view, front-of-house staff face double-booked time slots, parties assigned to undersized tables, outdated menu availability, and difficulty tracking guest arrivals, cancellations, and historical dining preferences.

### Proposed Solution
**BistroRMS** is a full-stack **Restaurant Table Reservation and Menu Management System** built with an **Angular 22 + Angular Material** frontend, a **Spring Boot 4.2 (Java 21 LTS)** REST API backend, and a **MySQL 8+** relational database. Receptionists and floor managers can maintain menu categories and dishes, configure dining tables and seating capacities, register and search customers, check real-time table availability for any date/time window and party size, create or edit conflict-free reservations, and manage arrival (`BOOKED -> CHECKED_IN -> COMPLETED`) or cancellation (`CANCELLED`) lifecycles.

### Project Objective and Scope
- **Objective:** Provide a reliable, conflict-free operational console for managing dining table reservations and menu catalog information for **one restaurant location**, backed by strict server-side business rules and durable MySQL persistence.
- **In Scope:** Menu categories and items (pricing, dietary tags, availability), dining tables (capacity, floor section, operational status), customer profiles and reservation history, table reservations with interval overlap and capacity enforcement, real-time table availability search, and an operational dashboard.
- **Explicitly Excluded:** Online ordering, payment gateways, third-party delivery integrations, POS billing, kitchen display operations, and authentication/Spring Security.
- **Persistence Scope:** Strictly **five** main persistent entities (`MenuCategory`, `MenuItem`, `DiningTable`, `Customer`, `Reservation`) with no extra tables or audit columns.

### Target Users
- **Restaurant Reception Staff:** Register walk-in/calling guests, check table availability, book/edit/cancel reservations, and check guests in upon arrival.
- **Floor Managers:** Monitor today's schedule and live table occupancy (`AVAILABLE`, `RESERVED`, `OCCUPIED`, `INACTIVE`), complete seated tables, and manage floor layout status.
- **Restaurant Administrators:** Maintain menu categories, dish pricing, dietary labels, availability status, and dining table configurations.

### Core Modules
1. **Operations Dashboard:** Live KPI cards, table occupancy breakdown, status distribution, today's reservation schedule with quick Check-In/Complete actions, and upcoming bookings.
2. **Menu Category & Menu Item Management:** Category CRUD + activate/deactivate (hiding items of inactive categories from standard selection) and Menu Item CRUD with search, category/dietary/availability filtering, detail modal, and pagination.
3. **Dining Table & Seating Capacity Management:** Visual floor-card grid with section, capacity (`1..20`), color-coded status, add/edit/deactivate/delete controls.
4. **Customer Profile Maintenance:** Customer registration/editing, directory search by name/phone/email, and a dedicated Customer Details page showing complete reservation history.
5. **Reservation Booking & Conflict Checking:** List View + Day/Calendar Schedule View, plus a 4-step **New/Edit Reservation Wizard** (`Customer -> Date/Time/Guests -> Check Availability -> Choose Table -> Confirm`) enforcing overlap and capacity rules.

### Expected Outcome
A complete, working Angular application persisting all valid data in MySQL 8+ through Spring Boot REST APIs, with end-to-end verification of both successful operations (`200`, `201`, `204`) and rejected business/validation violations (`400`, `404`, `409`, `422`) via automated test suites, Postman, and the browser UI.

---

## 3. Webpage Design and Frontend Implementation

The frontend is implemented in **Angular 22.3** (standalone components, modern `@if`/`@for` control flow, Angular Signals, lazy-loaded routes, typed reactive forms, functional route guards/resolvers) styled with **Angular Material 22 (Material 3)** with a responsive sidebar layout and light/dark theme toggle. **No React or JSON Server is used** — every view loads and mutates live data via the Spring Boot REST API.

| Angular / UI Area | Required Implementation & Project Details |
|---|---|
| **Dashboard** | `DashboardComponent` (`/dashboard`) calls `GET /api/dashboard/summary` to display 4 KPI cards (Today's Reservations, Tables Available/Total, Registered Customers, Active Menu Items), a stacked + progress-bar **Table Occupancy Overview**, **Today's Status Breakdown**, **Today's Reservations** list (with inline Check-In and Complete actions), and an **Upcoming Reservations** table. |
| **Master Data Pages** | **Menu Management (`/menu`):** Tabbed interface for Menu Items (search, category/dietary/availability filters, inactive-category toggle, pagination, sorting, detail modal, add/edit/delete) and Categories (search, add/edit, activate/deactivate, protected delete). **Dining Tables (`/tables`):** Searchable, filterable floor grid with color-coded status cards (`AVAILABLE`, `RESERVED`, `OCCUPIED`, `INACTIVE`), add/edit/deactivate/reactivate/delete. **Customers (`/customers`, `/customers/:id`):** Search by name/phone/email, register/edit/delete, and a routed Customer Details view pre-loaded via functional `customerResolver` & `numericIdGuard` showing full reservation history. |
| **Transaction Pages** | **Reservations (`/reservations`):** Toggle between searchable/filterable **List View** and chronological **Day / Calendar View** (with Prev Day / Today / Next Day + date picker), supporting Edit, Check-In, Complete, Cancel (with confirm dialog), and Delete. **Reservation Wizard (`/reservations/new`, `/reservations/:id/edit`):** 4-step `MatStepper` form allowing inline customer quick-registration, slot validation, live `GET /api/reservations/availability` lookup, selectable open table cards, review summary, and clear backend conflict/validation error display. |
| **Angular Components** | Reusable standalone components under `src/app/shared/components/` and `src/app/layout/`: `ShellComponent` (responsive sidenav + top toolbar + theme toggle + global progress bar), `PageHeaderComponent`, `StatusBadgeComponent`, `ConfirmDialogComponent`, `DataTableToolbarComponent`, `LoadingSpinnerComponent`, and `EmptyStateComponent`. |
| **Angular Services** | Centralized `ApiService` (`core/services/api.service.ts`) wrapping `HttpClient` with typed `get`, `post`, `put`, `patch`, and `delete` methods; domain services (`MenuCategoryService`, `MenuItemService`, `DiningTableService`, `CustomerService`, `ReservationService`, `DashboardService`) in `rms.services.ts`; functional `httpErrorLoadingInterceptor` managing global `LoadingService` state and `NotificationService` snackbar error notifications. |
| **Forms and Validation** | Typed Angular Reactive Forms (`FormBuilder.nonNullable.group`) across all dialogs and the reservation wizard. Enforces `required`, `minLength`/`maxLength`, 10-digit phone `pattern(/^[0-9]{10}$/)`, `email`, numeric bounds (`price >= 0.01`, `seatingCapacity 1..20`, `guestCount 1..20`), and custom validators (`notPastDateValidator`, `endAfterStartValidator`). Submit buttons remain disabled while invalid; `applyBackendFieldErrors()` maps backend `fieldErrors` directly onto form controls. |
| **Styling and Navigation** | Angular Material 3 theme (`src/styles.scss`) with custom CSS tokens, Material Icons, Light/Dark mode toggle, mobile breakpoint responsiveness (`BreakpointObserver`), lazy-loaded Angular Router configuration (`app.routes.ts`), and a dedicated 404 `NotFoundComponent` (`/not-found`). |

---

## 4. Entities, Tables and CRUD Operations

The database strictly implements **five** normalized persistent tables in **MySQL 8+ (`InnoDB`, `utf8mb4`)** defined in `backend/src/main/resources/schema.sql` and seeded by `backend/src/main/resources/data.sql` (**6 categories, 18 menu items, 10 dining tables, 10 customers, 16 reservations**).

| Entity / Table | Columns (PK / FK / Constraints) | Purpose & Relationship |
|---|---|---|
| **MenuCategory** (`menu_category`) | `category_id` (BIGINT PK AI), `category_name` (VARCHAR(100) UNIQUE NOT NULL), `description` (VARCHAR(500) NULL), `active` (BOOLEAN NOT NULL DEFAULT TRUE) | Groups menu dishes into logical sections. **One-to-Many (1 : 0..N)** with `MenuItem`. |
| **MenuItem** (`menu_item`) | `menu_item_id` (BIGINT PK AI), `item_code` (VARCHAR(30) UNIQUE NOT NULL), `item_name` (VARCHAR(120) NOT NULL), `category_id` (BIGINT FK NOT NULL), `price` (DECIMAL(10,2) NOT NULL CHECK > 0), `dietary_label` (ENUM: `VEG`, `NON_VEG`, `VEGAN`, `GLUTEN_FREE`, `NONE`), `availability_status` (ENUM: `AVAILABLE`, `UNAVAILABLE`) | Stores individual restaurant dishes. Each item belongs to **exactly one** `MenuCategory` (`ON DELETE RESTRICT`). |
| **DiningTable** (`dining_table`) | `table_id` (BIGINT PK AI), `table_number` (VARCHAR(20) UNIQUE NOT NULL), `seating_capacity` (INT NOT NULL CHECK 1..20), `section_name` (VARCHAR(60) NOT NULL), `table_status` (ENUM: `AVAILABLE`, `OCCUPIED`, `RESERVED`, `INACTIVE`) | Represents physical restaurant tables by section and capacity. **One-to-Many (1 : 0..N)** with `Reservation`. |
| **Customer** (`customer`) | `customer_id` (BIGINT PK AI), `customer_name` (VARCHAR(120) NOT NULL), `phone` (VARCHAR(20) UNIQUE NOT NULL), `email` (VARCHAR(150) UNIQUE NULL), `notes` (VARCHAR(500) NULL) | Maintains registered diner profiles and dietary/seating notes. **One-to-Many (1 : 0..N)** with `Reservation`. |
| **Reservation** (`reservation`) | `reservation_id` (BIGINT PK AI), `reservation_code` (VARCHAR(30) UNIQUE NOT NULL, e.g. `RSV-20261218-0001`), `customer_id` (BIGINT FK NOT NULL), `table_id` (BIGINT FK NOT NULL), `reservation_date` (DATE NOT NULL), `start_time` (TIME NOT NULL), `end_time` (TIME NOT NULL, CHECK `end_time > start_time`), `guest_count` (INT NOT NULL CHECK >= 1), `status` (ENUM: `BOOKED`, `CHECKED_IN`, `COMPLETED`, `CANCELLED`, `NO_SHOW`), `special_request` (VARCHAR(500) NULL) | Records table bookings linking **one** `Customer` and **one** `DiningTable` (`ON DELETE RESTRICT`). |

### Database Indexes & Constraints
- **Foreign Keys (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`):** `fk_menu_item_category`, `fk_reservation_customer`, `fk_reservation_table`.
- **Indexes:**
  - `idx_reservation_table_date_time` on `reservation (table_id, reservation_date, start_time)` — accelerates overlap and availability checks.
  - `idx_reservation_customer` on `reservation (customer_id)` — accelerates customer reservation history queries.
  - `idx_menu_item_category` on `menu_item (category_id)`.
- **Data Persistence:** `spring.jpa.hibernate.ddl-auto=validate` and `spring.sql.init.mode=never` ensure schema integrity and preserve all user-created rows across restarts.

### CRUD & Documented Business Rules (`docs/BUSINESS_RULES.md`)
Full CRUD (`GET` paginated/searchable collection, `GET` by ID, `POST`, `PUT`, `DELETE`) is implemented for all five entities, governed by service-layer rules:
1. **Overlap Prevention (`409 Conflict`):** A table cannot hold two non-cancelled reservations on the same date where `newStart < existingEnd AND newEnd > existingStart`. Enforced on both create and update (excluding the reservation ID being edited). Touching slots (e.g., `18:00–19:30` and `19:30–21:00`) are permitted.
2. **Capacity Limit (`422`):** `guestCount` must be `<= table.seatingCapacity`.
3. **Valid Date & Time Window (`422`):** `endTime` must be strictly after `startTime`; `reservationDate` cannot be in the past.
4. **Inactive Tables Blocked (`422`):** Tables with `tableStatus = INACTIVE` cannot be booked and are excluded from availability checks.
5. **Protected Deletion & Deactivation (`409 Conflict`):** Tables or customers with future non-cancelled (or historical) reservations cannot be hard-deleted; tables are deactivated (`INACTIVE`) via `PATCH /api/dining-tables/{id}/deactivate`.
6. **Category Protection (`409` / `422`):** Categories containing menu items cannot be deleted; deactivate via `PATCH /api/menu-categories/{id}/deactivate`, which hides their items from standard menu selection (`includeInactiveCategories=false`).
7. **Cancellation Frees Slot (`200 OK`):** `PATCH /api/reservations/{id}/cancel` transitions status to `CANCELLED`, immediately freeing the time interval for rebooking.
8. **Check-In & Completion (`422` / `200 OK`):** `PATCH /api/reservations/{id}/check-in` is permitted only for `BOOKED` reservations on today's date (sets table `OCCUPIED`); `PATCH /complete` transitions `CHECKED_IN -> COMPLETED` and frees the table to `AVAILABLE`.
9. **Unique Business Identifiers (`409 Conflict`):** Enforced for `categoryName`, `itemCode`, `tableNumber`, `phone`, `email` (nullable), and `reservationCode`.

### Entity-Relationship Diagram (ER Diagram)

```mermaid
erDiagram
    MENU_CATEGORY ||--o{ MENU_ITEM : "1 : 0..N (ON DELETE RESTRICT)"
    CUSTOMER ||--o{ RESERVATION : "1 : 0..N (ON DELETE RESTRICT)"
    DINING_TABLE ||--o{ RESERVATION : "1 : 0..N (ON DELETE RESTRICT)"

    MENU_CATEGORY {
        BIGINT category_id PK "AUTO_INCREMENT"
        VARCHAR category_name UK "NOT NULL"
        VARCHAR description "OPTIONAL (NULL)"
        BOOLEAN active "NOT NULL DEFAULT TRUE"
    }

    MENU_ITEM {
        BIGINT menu_item_id PK "AUTO_INCREMENT"
        VARCHAR item_code UK "NOT NULL"
        VARCHAR item_name "NOT NULL"
        BIGINT category_id FK "NOT NULL"
        DECIMAL price "NOT NULL CHECK > 0"
        ENUM dietary_label "VEG | NON_VEG | VEGAN | GLUTEN_FREE | NONE"
        ENUM availability_status "AVAILABLE | UNAVAILABLE"
    }

    DINING_TABLE {
        BIGINT table_id PK "AUTO_INCREMENT"
        VARCHAR table_number UK "NOT NULL"
        INT seating_capacity "NOT NULL CHECK 1..20"
        VARCHAR section_name "NOT NULL"
        ENUM table_status "AVAILABLE | OCCUPIED | RESERVED | INACTIVE"
    }

    CUSTOMER {
        BIGINT customer_id PK "AUTO_INCREMENT"
        VARCHAR customer_name "NOT NULL"
        VARCHAR phone UK "NOT NULL"
        VARCHAR email UK "OPTIONAL (NULL)"
        VARCHAR notes "OPTIONAL (NULL)"
    }

    RESERVATION {
        BIGINT reservation_id PK "AUTO_INCREMENT"
        VARCHAR reservation_code UK "NOT NULL"
        BIGINT customer_id FK "NOT NULL"
        BIGINT table_id FK "NOT NULL"
        DATE reservation_date "NOT NULL"
        TIME start_time "NOT NULL"
        TIME end_time "NOT NULL"
        INT guest_count "NOT NULL CHECK >= 1"
        ENUM status "BOOKED | CHECKED_IN | COMPLETED | CANCELLED | NO_SHOW"
        VARCHAR special_request "OPTIONAL (NULL)"
    }
```

---

## 5. Frontend, Backend, Database and Connectivity

### Layered Architecture

```mermaid
flowchart LR
    UI["Angular 22 + Material SPA\n(localhost:4200)"] -- "HTTP / JSON (CORS)" --> CTRL["Spring Boot 4.2 REST Controllers\n(@Valid DTOs, Swagger UI)"]
    CTRL --> SVC["Service Layer\n(Business Rules & Transactions)"]
    SVC --> REPO["Spring Data JPA Repositories\n(JPQL Overlap & Availability Queries)"]
    REPO --> DB[("MySQL 8.0 InnoDB\nrestaurant_rms (5 Tables)")]
```

| Layer | Implementation in This Project |
|---|---|
| **Frontend** | Angular 22.3 standalone components, lazy-loaded Router, typed reactive forms, Angular Material 22 UI, `HttpClient` wrapped in `ApiService` and per-entity services, functional HTTP loading/error interceptor. |
| **API / Connectivity** | JSON REST over HTTP with CORS configured for `http://localhost:4200` (and configurable `CORS_ALLOWED_ORIGINS`). Standard error payloads (`{ timestamp, status, error, message, path, fieldErrors }`) via `@RestControllerAdvice` (`GlobalExceptionHandler`) using HTTP `200`, `201` (`+ Location`), `204`, `400`, `404`, `409`, `422`. |
| **Backend** | Spring Boot 4.2.1 (Java 21 LTS, Maven Wrapper). Clean package separation: `controller`, `service`, `service.impl`, `repository`, `entity`, `dto.request`, `dto.response` (Java records — entities are never exposed directly), `mapper`, `exception`, `config`. Swagger UI at `/swagger-ui.html`, Actuator at `/actuator/health`. |
| **Database** | MySQL 8.0 (`restaurant_rms`, `InnoDB`, `utf8mb4`) managed through HikariCP + Hibernate ORM 7.4 (`ddl-auto=validate`). All changes persist across backend and browser restarts. |
| **Testing Tools** | JUnit 5 + Mockito + `@DataJpaTest` + `@SpringBootTest` (MockMvc), Angular Vitest 5, Postman Collection v2.1 (`docs/postman/`), Browser DevTools, MySQL CLI / Workbench, Git & GitHub. |

### REST API Endpoint Summary

| Resource | Endpoints & Key Query Parameters | Status Codes |
|---|---|---|
| **Menu Categories** | `GET /api/menu-categories` (`?q=&activeOnly=&page=&size=&sort=`), `GET /{id}`, `POST`, `PUT /{id}`, `PATCH /{id}/deactivate`, `PATCH /{id}/activate`, `DELETE /{id}` | `200`, `201`, `204`, `400`, `404`, `409` |
| **Menu Items** | `GET /api/menu-items` (`?q=&categoryId=&dietaryLabel=&availabilityStatus=&includeInactiveCategories=&page=&size=&sort=`), `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` | `200`, `201`, `204`, `400`, `404`, `409`, `422` |
| **Dining Tables** | `GET /api/dining-tables` (`?q=&status=&minCapacity=&page=&size=&sort=`), `GET /{id}`, `POST`, `PUT /{id}`, `PATCH /{id}/deactivate`, `PATCH /{id}/status?status=`, `DELETE /{id}` | `200`, `201`, `204`, `400`, `404`, `409` |
| **Customers** | `GET /api/customers` (`?q=&page=&size=&sort=`), `GET /{id}`, `GET /{id}/reservations`, `POST`, `PUT /{id}`, `DELETE /{id}` | `200`, `201`, `204`, `400`, `404`, `409` |
| **Reservations** | `GET /api/reservations` (`?q=&date=&status=&tableId=&customerId=&page=&size=&sort=`), `GET /api/reservations/availability` (`?date=&startTime=&endTime=&guests=`), `GET /{id}`, `POST`, `PUT /{id}`, `PATCH /{id}/cancel`, `PATCH /{id}/check-in`, `PATCH /{id}/complete`, `DELETE /{id}` | `200`, `201`, `204`, `400`, `404`, `409`, `422` |
| **Dashboard & Ops** | `GET /api/dashboard/summary`, `GET /swagger-ui.html`, `GET /actuator/health` | `200` |

---

## 6. Back-end Server

- **Live Spring Boot + MySQL Server:** No mock data or JSON Server is used. The backend (`com.rms.RestaurantRmsApplication`) connects directly to MySQL 8.0 (`jdbc:mysql://localhost:3306/restaurant_rms`) via environment variables (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`) defined in `backend/src/main/resources/application.yml` with `.env.example` provided (no secrets committed).
- **Schema Validation & Persistence:** Verified startup against live **MySQL 8.0.46** with Hibernate `ddl-auto=validate` passing with zero mismatches (`Started RestaurantRmsApplication in 4.739 seconds`). All created/updated/cancelled records remain stored in MySQL after server restarts.
- **No Security Overhead:** Spring Security and authentication are excluded per specification so all REST endpoints and Swagger UI are directly testable for evaluation.

---

## 7. Screenshots: Step-by-Step Evidence

### Screenshot 1 – Project Setup
*Show IDE/Explorer repository structure (`/backend`, `/frontend`, `/docs`, `pom.xml`, `package.json`, `application.yml`, `schema.sql`, `.env.example`).*  
`[Insert screenshot here]`

### Screenshot 2 – Home / Dashboard
*Show `/dashboard` displaying KPI cards, Table Occupancy bars, Today's Status Breakdown, Today's Reservations list, Upcoming Reservations, and sidebar navigation.*  
`[Insert screenshot here]`

### Screenshot 3 – Create
*Show a valid Create form (e.g., Menu Item dialog or 4-Step Reservation Wizard with live table availability results) and the newly saved record with confirmation toast.*  
`[Insert screenshot here]`

### Screenshot 4 – Read / List / Detail
*Show searchable/filtered Menu Items or Customers list AND a detail view (Customer Details page `/customers/:id` with Reservation History, or Reservations Day View).*  
`[Insert screenshot here]`

### Screenshot 5 – Update
*Show an existing record being edited (e.g., editing a Reservation time slot or Menu Item price) and the updated persisted value after page refresh.*  
`[Insert screenshot here]`

### Screenshot 6 – Delete / Status Transition
*Show the Confirm Dialog for cancelling a reservation (or deactivating a table/category / permitted delete) and the resulting updated list/status badge.*  
`[Insert screenshot here]`

### Screenshot 7 – API / Backend (Postman & Swagger UI)
*Show Postman requests/responses for `GET`, `POST` (`201 Created` + `Location` header), `POST` conflict (`409` overlap / `422` capacity), `PUT` (`200 OK`), and `PATCH` cancel / `DELETE` (`204 No Content`), plus `/swagger-ui.html`.*  
`[Insert screenshot here]`

### Screenshot 8 – Database (MySQL Evidence)
*Show MySQL Workbench or CLI output for `SHOW TABLES;` (5 tables), `SHOW CREATE TABLE reservation;` (PK, FK `ON DELETE RESTRICT`, `CHECK`, composite index), and `SELECT` sample rows confirming persistence.*  
`[Insert screenshot here]`

---

## 8. Source Code and GitHub Link

- **GitHub Repository:** https://github.com/revansai25-ux/restaruant-rms (Branch: `main`)
- **Included Submission Artifacts:**
  - `README.md` — full overview, diagrams, setup steps, API summary, business rules, and test commands
  - `backend/pom.xml`, `backend/mvnw`, `backend/mvnw.cmd` — Spring Boot 4.2.1 (Java 21) build & Maven Wrapper
  - `backend/src/main/resources/schema.sql` & `data.sql` — MySQL 8+ schema and realistic seed dataset
  - `frontend/package.json` & `frontend/angular.json` — Angular 22.3 + Angular Material configuration
  - `docs/API_SUMMARY.md`, `docs/BUSINESS_RULES.md`, `docs/ER_DIAGRAM.md`, `docs/TEST_RESULTS.md`, `docs/DEPLOYMENT.md`
  - `docs/postman/restaurant.postman_collection.json` & `restaurant.postman_environment.json`
  - `.env.example` & `.gitignore` — verified zero passwords, tokens, `node_modules/`, `target/`, or `.env` files committed.

---

## 9. Testing and Results

### Automated Test Suites Executed
- **Backend (`cd backend; .\mvnw.cmd test`):** **17 / 17 tests passed** (0 failures, 0 errors) across `ReservationServiceImplTest` (Mockito), `CatalogAndResourceServiceTest` (Mockito), `ReservationRepositoryDataJpaTest` (`@DataJpaTest`), and `RestaurantRmsIntegrationTest` (`@SpringBootTest` + MockMvc).
- **Frontend (`cd frontend; npm run build; npm test -- --watch=false`):** Production build succeeded cleanly with lazy-loaded chunks; Vitest passed **4 / 4 test files (7 / 7 tests)** (`app.spec.ts`, `status-badge.component.spec.ts`, `reservation.service.spec.ts`, `form-validators.spec.ts`).
- **Postman Collection:** Automated `pm.test(...)` scripts included for CRUD, `409` overlap, `422` over-capacity, `400` validation, and cancel-then-rebook.

### Test Case Matrix

| Test Case | Steps / Input | Expected Result | Actual Result |
|---|---|---|---|
| **Create / Read (Categories, Items, Tables)** | `POST /api/menu-categories`, `POST /api/menu-items` (linked to category), `POST /api/dining-tables`; retrieve via `GET` list (search + pagination) and `GET /{id}`. | Records created (`201 Created` + `Location` header), persisted in MySQL, and displayed in UI list & detail views. | **Pass** |
| **Register Customer & Book Table** | `POST /api/customers` (valid 10-digit phone & email); query `GET /api/reservations/availability`; submit `POST /api/reservations` via Wizard/API. | Customer saved (`201`), available tables returned, booking created (`201`) with code `RSV-YYYYMMDD-XXXX` and status `BOOKED`. | **Pass** |
| **Update (Excluding Self from Overlap)** | Edit an existing reservation (`PUT /api/reservations/{id}`) shifting time from `18:00–19:30` to `18:30–20:00` on the same table; also update a menu item price; refresh page. | Overlap check excludes the reservation being edited; returns `200 OK`; updated values persist after refresh. | **Pass** |
| **Delete / Status Transitions** | Delete an unused item (`204`); attempt `DELETE` on a category with items (`409`) or table/customer with future bookings (`409`); deactivate table (`INACTIVE`); run `PATCH /check-in` (today `BOOKED -> CHECKED_IN`) and `PATCH /complete` (`COMPLETED`). | Permitted deletes return `204`; protected deletes blocked with `409`; deactivate and check-in/complete update statuses cleanly. | **Pass** |
| **Invalid Input Validation** | Submit `POST /api/customers` with 1-char name, 5-digit phone `"12345"`, malformed email `"not-an-email"`; submit `endTime <= startTime` or past date. | Returns `400 Bad Request` / `422` with structured `fieldErrors`; Angular forms block submission and highlight invalid fields; no invalid row saved. | **Pass** |
| **Business Rule 1: Overlapping Reservation** | Book Table `T40` for tomorrow `18:00–19:30`, then submit a second `POST /api/reservations` on `T40` for `19:00–20:30` same date. | Rejected with `409 Conflict` and clear overlap message targeting `tableId`. | **Pass** |
| **Business Rule 2: Over-Capacity Booking** | Submit `POST /api/reservations` with `guestCount = 8` for a 4-seat table (`seatingCapacity = 4`). | Rejected with `422 Unprocessable Entity` and `fieldErrors` on `guestCount`. | **Pass** |
| **Business Rule 4: Inactive Table Booking** | Query `/api/reservations/availability` and attempt `POST /api/reservations` targeting an `INACTIVE` table (`T10`). | Excluded from availability results; direct booking rejected with `422 Unprocessable Entity`. | **Pass** |
| **Business Rule 7: Cancel Frees Slot & Rebook** | Call `PATCH /api/reservations/{id}/cancel`, re-check `/api/reservations/availability`, then submit `POST /api/reservations` for the exact same table & time slot. | Status changes to `CANCELLED` (`200`), table reappears in availability, and rebooking succeeds (`201 Created`). | **Pass** |

---

## 10. Final Submission Checklist

- [x] **Problems, objective, target users, scope, and workflow are explained** — Documented in Section 2, `README.md`, and `docs/BUSINESS_RULES.md`.
- [x] **Angular UI uses components, routing, forms, and `HttpClient` services** — Standalone Angular 22 components, lazy-loaded routes with functional guard/resolver, typed reactive forms, Angular Material UI, centralized `ApiService` + HTTP interceptor (`ng build` & `7/7` Vitest specs pass).
- [x] **Spring Boot uses controller, service, and repository layers** — Strictly layered `controller -> service / service.impl -> repository` with DTO records, Bean Validation, and `@RestControllerAdvice` (`17/17` JUnit 5/Mockito/JPA/Integration tests pass).
- [x] **MySQL schema, PK/FK relationships, and ER diagram are included** — Strictly 5 `InnoDB` `utf8mb4` tables in `schema.sql`, realistic seed data in `data.sql`, verified against live MySQL 8.0.46 with `ddl-auto=validate`, plus Mermaid ER diagram in Section 4 and `docs/ER_DIAGRAM.md`.
- [x] **CRUD is implemented for all five entities, with documented status/deletion rules** — Full CRUD for `MenuCategory`, `MenuItem`, `DiningTable`, `Customer`, and `Reservation` with overlap, capacity, protected delete, deactivate, cancel, check-in, and complete workflows.
- [x] **REST APIs are tested using Postman and called from Angular** — Postman collection & environment provided in `docs/postman/`; Swagger UI live at `/swagger-ui.html`; Angular app wired exclusively to Spring Boot REST APIs.
