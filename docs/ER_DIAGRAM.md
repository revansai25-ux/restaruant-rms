# Entity-Relationship Diagram

The database contains **strictly five persistent entities** (`menu_category`, `menu_item`, `dining_table`, `customer`, `reservation`) in MySQL 8+ using `InnoDB` and `utf8mb4`.

## Relationships
- **MenuCategory (1) -> (0..N) MenuItem**: Each menu item belongs to exactly one required category (`category_id NOT NULL`, `ON DELETE RESTRICT`); a category may optionally have zero or many menu items.
- **Customer (1) -> (0..N) Reservation**: Each reservation belongs to exactly one required customer (`customer_id NOT NULL`, `ON DELETE RESTRICT`); a registered customer may optionally have zero or many reservations.
- **DiningTable (1) -> (0..N) Reservation**: Each reservation is assigned to exactly one required dining table (`table_id NOT NULL`, `ON DELETE RESTRICT`); a dining table may optionally have zero or many reservations over time.

```mermaid
erDiagram
    MENU_CATEGORY ||--o{ MENU_ITEM : "categorizes (1:0..N, ON DELETE RESTRICT)"
    CUSTOMER ||--o{ RESERVATION : "books (1:0..N, ON DELETE RESTRICT)"
    DINING_TABLE ||--o{ RESERVATION : "hosts (1:0..N, ON DELETE RESTRICT)"

    MENU_CATEGORY {
        BIGINT category_id PK "AUTO_INCREMENT"
        VARCHAR category_name UK "NOT NULL"
        VARCHAR description "NULL (optional)"
        BOOLEAN active "NOT NULL DEFAULT TRUE"
    }

    MENU_ITEM {
        BIGINT menu_item_id PK "AUTO_INCREMENT"
        VARCHAR item_code UK "NOT NULL"
        VARCHAR item_name "NOT NULL"
        BIGINT category_id FK "NOT NULL -> menu_category"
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
        VARCHAR email UK "NULL (optional)"
        VARCHAR notes "NULL (optional)"
    }

    RESERVATION {
        BIGINT reservation_id PK "AUTO_INCREMENT"
        VARCHAR reservation_code UK "NOT NULL (RSV-YYYYMMDD-XXXX)"
        BIGINT customer_id FK "NOT NULL -> customer"
        BIGINT table_id FK "NOT NULL -> dining_table"
        DATE reservation_date "NOT NULL"
        TIME start_time "NOT NULL"
        TIME end_time "NOT NULL (CHECK > start_time)"
        INT guest_count "NOT NULL CHECK >= 1"
        ENUM status "BOOKED | CHECKED_IN | COMPLETED | CANCELLED | NO_SHOW"
        VARCHAR special_request "NULL (optional)"
    }
```

## Indexes
- `idx_menu_item_category` on `menu_item (category_id)`
- `idx_reservation_table_date_time` on `reservation (table_id, reservation_date, start_time)` — optimizes interval overlap and availability checks
- `idx_reservation_customer` on `reservation (customer_id)` — optimizes customer reservation history lookups
