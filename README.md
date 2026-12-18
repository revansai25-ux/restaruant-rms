# Restaurant Table Reservation & Menu Management System (BistroRMS)

A complete, submission-ready full-stack web application for **one restaurant location**, built with **Angular 22 + Angular Material**, **Spring Boot 4.2 (Java 21 LTS)**, and **MySQL 8+**.

---

## 1. Overview & Problem Statement

Single-location restaurants often struggle with double-booked tables, manual paper seating charts, inconsistent party-to-table sizing, and disconnected menu lists. **BistroRMS** centralizes floor seating, customer records, live availability lookup, reservation lifecycles (`BOOKED -> CHECKED_IN -> COMPLETED` or `CANCELLED`), and menu catalog management behind a clean RESTful API and responsive Angular console.

## 2. Scope (Strict)

- **Included:** Menu categories & items (with dietary tags and availability), dining tables (capacity, section, status), customer directory & reservation history, table reservations with overlap/capacity enforcement, real-time availability lookup, and an operations dashboard.
- **Excluded (by design):** Online ordering, payments, delivery integration, POS billing, kitchen display operations, and authentication/Spring Security.
- **Database Constraint:** Strictly **5 persistent entities** (`MenuCategory`, `MenuItem`, `DiningTable`, `Customer`, `Reservation`) with no extra tables or audit columns.

---

## 3. Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Angular 22.3 (standalone components, `@if`/`@for`, signals, typed reactive forms, functional route guard & resolver, lazy-loaded routes), Angular Material 22 (Material 3 light/dark theme), TypeScript 6, Vitest |
| **Backend** | Spring Boot 4.2.1 (verified via `start.spring.io`), Java 21 (LTS), Maven (`mvnw` included), Spring Web MVC, Spring Data JPA (Hibernate), Jakarta Bean Validation, Spring Boot Actuator, springdoc-openapi 3 (Swagger UI) |
| **Database** | MySQL 8+ (`InnoDB`, `utf8mb4`), `schema.sql` + `data.sql`, JPA `ddl-auto=validate` (and `dev` profile with `update`) |
| **Testing** | JUnit 5, Mockito, `@DataJpaTest`, `@SpringBootTest` + MockMvc, H2 (test scope only), Angular Vitest, Postman Collection v2.1 |

---

## 4. Repository Structure

```text
rms/
├── backend/                     # Spring Boot 4.2.1 REST API (Java 21, Maven Wrapper)
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   └── src/
│       ├── main/
│       │   ├── java/com/rms/
│       │   │   ├── config/      # CorsConfig, OpenApiConfig, TimeConfig
│       │   │   ├── controller/  # Thin REST controllers (6)
│       │   │   ├── dto/         # Java 21 request & response records
│       │   │   ├── entity/      # 5 JPA entities + 4 enums
│       │   │   ├── exception/   # Custom exceptions + @RestControllerAdvice
│       │   │   ├── mapper/      # EntityMapper
│       │   │   ├── repository/  # Spring Data JPA repositories (5)
│       │   │   └── service/     # Interfaces + service.impl business rules
│       │   └── resources/
│       │       ├── application.yml
│       │       ├── application-dev.yml
│       │       ├── schema.sql   # DDL for 5 tables, FKs, CHECKs, indexes
│       │       └── data.sql     # 6 categories, 18 items, 10 tables, 10 customers, 16 reservations
│       └── test/                # Unit, @DataJpaTest, and @SpringBootTest suites
├── frontend/                    # Angular 22 + Angular Material SPA
│   ├── package.json
│   └── src/
│       ├── environments/        # API base URL configs
│       └── app/
│           ├── core/            # Models, ApiService, entity services, interceptor, validators, guard/resolver
│           ├── shared/          # PageHeader, StatusBadge, ConfirmDialog, DataTableToolbar, Spinner, EmptyState
│           ├── layout/          # Responsive sidebar + top navbar + light/dark mode toggle
│           └── features/        # dashboard, menu, tables, customers, reservations, not-found
├── docs/
│   ├── BUSINESS_RULES.md        # Detailed service-layer business rules
│   ├── API_SUMMARY.md           # Full endpoint & error payload reference
│   ├── ER_DIAGRAM.md            # Mermaid ER diagram & cardinality notes
│   ├── TEST_RESULTS.md          # Executed test case matrix
│   ├── SCREENSHOTS_CHECKLIST.md # Evaluation screenshots guide
│   └── postman/                 # Postman collection + local environment JSON
├── .env.example
├── .gitignore
└── README.md
```

---

## 5. Architecture Diagram

```mermaid
flowchart LR
    User["Restaurant Staff (Browser)"] --> Angular["Angular 22 SPA\n(Material UI, Reactive Forms,\nHttpClient + Error Interceptor)"]
    Angular -- "REST / JSON (CORS localhost:4200)" --> Controller["Spring Boot 4.2 Controllers\n(@Valid DTOs, Swagger UI)"]
    Controller --> Service["Service Layer\n(Business Rules: Overlap,\nCapacity, Lifecycle, Uniqueness)"]
    Service --> Repo["Spring Data JPA Repositories\n(JPQL Queries, Pagination)"]
    Repo --> MySQL[("MySQL 8+ (InnoDB, utf8mb4)\n5 Normalized Tables")]
```

---

## 6. Entity-Relationship Diagram

See full details in [docs/ER_DIAGRAM.md](docs/ER_DIAGRAM.md).

```mermaid
erDiagram
    MENU_CATEGORY ||--o{ MENU_ITEM : "categorizes (1:0..N, ON DELETE RESTRICT)"
    CUSTOMER ||--o{ RESERVATION : "books (1:0..N, ON DELETE RESTRICT)"
    DINING_TABLE ||--o{ RESERVATION : "hosts (1:0..N, ON DELETE RESTRICT)"

    MENU_CATEGORY {
        BIGINT category_id PK
        VARCHAR category_name UK
        VARCHAR description
        BOOLEAN active
    }

    MENU_ITEM {
        BIGINT menu_item_id PK
        VARCHAR item_code UK
        VARCHAR item_name
        BIGINT category_id FK
        DECIMAL price
        ENUM dietary_label
        ENUM availability_status
    }

    DINING_TABLE {
        BIGINT table_id PK
        VARCHAR table_number UK
        INT seating_capacity
        VARCHAR section_name
        ENUM table_status
    }

    CUSTOMER {
        BIGINT customer_id PK
        VARCHAR customer_name
        VARCHAR phone UK
        VARCHAR email UK
        VARCHAR notes
    }

    RESERVATION {
        BIGINT reservation_id PK
        VARCHAR reservation_code UK
        BIGINT customer_id FK
        BIGINT table_id FK
        DATE reservation_date
        TIME start_time
        TIME end_time
        INT guest_count
        ENUM status
        VARCHAR special_request
    }
```

---

## 7. Prerequisites

- **Java 21+** (JDK 21 LTS or newer)
- **Node.js 20+** and **npm 10+**
- **MySQL Server 8.0+** (running locally on port `3306`)
- **Postman** (optional, for importing the API test collection)

---

## 8. Step-by-Step Setup & Running Locally

### Step 1: Initialize the MySQL Database
Run the schema and seed data scripts against your local MySQL 8+ server:

```bash
mysql -u root -p < backend/src/main/resources/schema.sql
mysql -u root -p < backend/src/main/resources/data.sql
```

*(On Windows PowerShell with MySQL 8 installed at the default path:)*
```powershell
Get-Content backend\src\main\resources\schema.sql | & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p
Get-Content backend\src\main\resources\data.sql   | & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p
```

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env` (never commit `.env`) and set your local MySQL credentials in your shell:

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/restaurant_rms?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&characterEncoding=UTF-8"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
```

### Step 3: Run the Spring Boot Backend
From `/backend`:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```
*(Optional dev profile with `ddl-auto=update`: `.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"`)*

Verify backend endpoints:
- API Base URL: `http://localhost:8080/api`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Actuator Health: `http://localhost:8080/actuator/health`

### Step 4: Run the Angular Frontend
From `/frontend`:

```powershell
cd frontend
npm install
npm start
```

Open `http://localhost:4200` in your browser. Data persists in MySQL across backend and frontend restarts.

---

## 9. API Endpoint Summary

Full documentation is in [docs/API_SUMMARY.md](docs/API_SUMMARY.md) and live at `/swagger-ui.html`.

| Resource | Endpoints |
|---|---|
| **Menu Categories** | `GET /api/menu-categories`, `GET /{id}`, `POST`, `PUT /{id}`, `PATCH /{id}/deactivate`, `PATCH /{id}/activate`, `DELETE /{id}` |
| **Menu Items** | `GET /api/menu-items` (`q`, `categoryId`, `dietaryLabel`, `availabilityStatus`, `includeInactiveCategories`), `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| **Dining Tables** | `GET /api/dining-tables` (`q`, `status`, `minCapacity`), `GET /{id}`, `POST`, `PUT /{id}`, `PATCH /{id}/deactivate`, `PATCH /{id}/status`, `DELETE /{id}` |
| **Customers** | `GET /api/customers` (`q`), `GET /{id}`, `GET /{id}/reservations`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| **Reservations** | `GET /api/reservations` (`q`, `date`, `status`, `tableId`, `customerId`), `GET /availability`, `GET /{id}`, `POST`, `PUT /{id}`, `PATCH /{id}/cancel`, `PATCH /{id}/check-in`, `PATCH /{id}/complete`, `DELETE /{id}` |
| **Dashboard** | `GET /api/dashboard/summary` |

---

## 10. Business Rules Summary

Full specification is in [docs/BUSINESS_RULES.md](docs/BUSINESS_RULES.md):
1. **No Overlapping Slots (`409`):** A table cannot hold two non-cancelled overlapping reservations on the same date (`newStart < existingEnd AND newEnd > existingStart`). Applies to both create and update (excluding the edited reservation).
2. **Seating Capacity (`422`):** `guestCount <= table.seatingCapacity`.
3. **Valid Date/Time (`422`):** `endTime > startTime` and `reservationDate >= today`.
4. **Inactive Tables (`422`):** `INACTIVE` tables cannot be booked and are excluded from availability.
5. **Protected Deletion (`409`):** Tables/customers with future (or existing) reservations cannot be deleted; deactivate tables (`INACTIVE`) instead.
6. **Category Protection (`409`/`422`):** Categories with items cannot be deleted; deactivating a category hides its items from standard selection.
7. **Cancellation Frees Slot (`200`):** `CANCELLED` reservations no longer block availability or overlap checks.
8. **Check-In Rule (`422`):** Only `BOOKED` reservations on today's date can be checked in (`CHECKED_IN` + table `OCCUPIED`); `COMPLETED` frees the table.
9. **Unique Constraints (`409`):** `categoryName`, `itemCode`, `tableNumber`, `phone`, `email` (nullable), and `reservationCode`.

---

## 11. Running Automated Tests

### Backend Tests (JUnit 5, Mockito, `@DataJpaTest`, `@SpringBootTest`)
```powershell
cd backend
.\mvnw.cmd test
```

### Frontend Tests & Production Build (Angular + Vitest)
```powershell
cd frontend
npm test -- --watch=false
npm run build
```

### Postman Collection
Import both files from `docs/postman/`:
- `docs/postman/restaurant.postman_collection.json`
- `docs/postman/restaurant.postman_environment.json`

Run the collection via Postman Runner against `http://localhost:8080` to verify CRUD, `409` overlap, `422` over-capacity, `400` validation errors, and cancel-then-rebook.

---

## 12. Screenshots to Capture for Submission

See [docs/SCREENSHOTS_CHECKLIST.md](docs/SCREENSHOTS_CHECKLIST.md) for the complete capture guide:
- Project directory structure (`/backend`, `/frontend`, `/docs`, `.env.example`)
- Dashboard KPIs, occupancy bar, today's & upcoming reservations
- Create flows (Menu item/category modal + 4-step Reservation Wizard with live availability)
- Read/Search/Filter/Detail views (Filtered menu, Customer detail with reservation history, Reservations Day View)
- Update flow (Editing reservation/item)
- Delete / Cancel flow (Confirm dialog, blocked delete / conflict error display)
- Postman `GET`, `POST` (`201`, `409`, `422`, `400`), `PUT`, `PATCH` cancel/rebook, `DELETE` + Swagger UI
- MySQL `SHOW TABLES`, `SHOW CREATE TABLE` (PK/FK/CHECK/INDEX), and persistence after server restart
