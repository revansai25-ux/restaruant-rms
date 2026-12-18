# REST API Summary

Base URL: `http://localhost:8080`
Interactive OpenAPI / Swagger UI: `http://localhost:8080/swagger-ui.html`
OpenAPI JSON Spec: `http://localhost:8080/v3/api-docs`
Health Endpoint: `http://localhost:8080/actuator/health`

## Standard Error Response Format

All error responses (`400`, `404`, `409`, `422`, `500`) conform to:

```json
{
  "timestamp": "2026-12-18T12:00:00Z",
  "status": 409,
  "error": "Conflict",
  "message": "Table 'T04' already has an overlapping reservation on 2026-12-19 between 19:00 and 20:30",
  "path": "/api/reservations",
  "fieldErrors": [
    {
      "field": "tableId",
      "message": "Table is already booked for an overlapping time slot"
    }
  ]
}
```

## Pagination & Sorting Parameters

All collection `GET` endpoints support:
- `page` (0-indexed integer, default `0`)
- `size` (items per page, default `20`)
- `sort` (`fieldName,asc` or `fieldName,desc`)
- `q` (case-insensitive search query)

---

## Endpoints

### 1. Menu Categories (`/api/menu-categories`)
| Method | Endpoint | Description | Success Status |
|---|---|---|---|
| `GET` | `/api/menu-categories` | Paginated list (`q`, `activeOnly`, `page`, `size`, `sort`) | `200 OK` |
| `GET` | `/api/menu-categories/{id}` | Retrieve category by ID (includes `itemCount`) | `200 OK` |
| `POST` | `/api/menu-categories` | Create category (`Location` header returned) | `201 Created` |
| `PUT` | `/api/menu-categories/{id}` | Update category | `200 OK` |
| `PATCH` | `/api/menu-categories/{id}/deactivate` | Set `active = false` | `200 OK` |
| `PATCH` | `/api/menu-categories/{id}/activate` | Set `active = true` | `200 OK` |
| `DELETE` | `/api/menu-categories/{id}` | Delete empty category (`409` if items exist) | `204 No Content` |

### 2. Menu Items (`/api/menu-items`)
| Method | Endpoint | Description | Success Status |
|---|---|---|---|
| `GET` | `/api/menu-items` | Paginated list (`q`, `categoryId`, `dietaryLabel`, `availabilityStatus`, `includeInactiveCategories`) | `200 OK` |
| `GET` | `/api/menu-items/{id}` | Retrieve menu item by ID | `200 OK` |
| `POST` | `/api/menu-items` | Create menu item (`Location` header returned) | `201 Created` |
| `PUT` | `/api/menu-items/{id}` | Update menu item | `200 OK` |
| `DELETE` | `/api/menu-items/{id}` | Delete menu item | `204 No Content` |

### 3. Dining Tables (`/api/dining-tables`)
| Method | Endpoint | Description | Success Status |
|---|---|---|---|
| `GET` | `/api/dining-tables` | Paginated list (`q`, `status`, `minCapacity`, `page`, `size`, `sort`) | `200 OK` |
| `GET` | `/api/dining-tables/{id}` | Retrieve dining table by ID | `200 OK` |
| `POST` | `/api/dining-tables` | Create dining table (`Location` header returned) | `201 Created` |
| `PUT` | `/api/dining-tables/{id}` | Update dining table | `200 OK` |
| `PATCH` | `/api/dining-tables/{id}/deactivate` | Set `tableStatus = INACTIVE` | `200 OK` |
| `PATCH` | `/api/dining-tables/{id}/status?status=...` | Change table status (`AVAILABLE`, `OCCUPIED`, `RESERVED`, `INACTIVE`) | `200 OK` |
| `DELETE` | `/api/dining-tables/{id}` | Delete unused table (`409` if reservations exist) | `204 No Content` |

### 4. Customers (`/api/customers`)
| Method | Endpoint | Description | Success Status |
|---|---|---|---|
| `GET` | `/api/customers` | Paginated list (`q` searches name, phone, email) | `200 OK` |
| `GET` | `/api/customers/{id}` | Retrieve customer by ID | `200 OK` |
| `GET` | `/api/customers/{id}/reservations` | Retrieve customer reservation history (newest first) | `200 OK` |
| `POST` | `/api/customers` | Register customer (`Location` header returned) | `201 Created` |
| `PUT` | `/api/customers/{id}` | Update customer | `200 OK` |
| `DELETE` | `/api/customers/{id}` | Delete customer (`409` if reservations exist) | `204 No Content` |

### 5. Reservations (`/api/reservations`)
| Method | Endpoint | Description | Success Status |
|---|---|---|---|
| `GET` | `/api/reservations` | Paginated list (`q`, `date`, `status`, `tableId`, `customerId`) | `200 OK` |
| `GET` | `/api/reservations/{id}` | Retrieve reservation by ID | `200 OK` |
| `GET` | `/api/reservations/availability` | Find free tables (`date`, `startTime`, `endTime`, `guests`, optional `excludeReservationId`) | `200 OK` |
| `POST` | `/api/reservations` | Create reservation (`409` overlap, `422` capacity/date/inactive) | `201 Created` |
| `PUT` | `/api/reservations/{id}` | Update reservation (overlap excludes self) | `200 OK` |
| `PATCH` | `/api/reservations/{id}/cancel` | Cancel reservation and free slot | `200 OK` |
| `PATCH` | `/api/reservations/{id}/check-in` | Check in a `BOOKED` reservation on today's date | `200 OK` |
| `PATCH` | `/api/reservations/{id}/complete` | Complete a `CHECKED_IN` reservation and free table | `200 OK` |
| `DELETE` | `/api/reservations/{id}` | Delete reservation | `204 No Content` |

### 6. Dashboard (`/api/dashboard`)
| Method | Endpoint | Description | Success Status |
|---|---|---|---|
| `GET` | `/api/dashboard/summary` | Today's reservation counts, status breakdown, table occupancy, today & upcoming bookings, customer/menu KPIs | `200 OK` |
