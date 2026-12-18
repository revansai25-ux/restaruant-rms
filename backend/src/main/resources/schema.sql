-- ============================================================================
-- Restaurant Table Reservation and Menu Management System (RMS)
-- Database Schema (MySQL 8+, InnoDB, utf8mb4)
-- Strictly 5 persistent tables: menu_category, menu_item, dining_table,
-- customer, reservation
-- ============================================================================

CREATE DATABASE IF NOT EXISTS restaurant_rms
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE restaurant_rms;

-- 1. Menu Category
CREATE TABLE IF NOT EXISTS menu_category (
    category_id   BIGINT       NOT NULL AUTO_INCREMENT,
    category_name VARCHAR(100) NOT NULL,
    description   VARCHAR(500) NULL,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_menu_category PRIMARY KEY (category_id),
    CONSTRAINT uq_menu_category_name UNIQUE (category_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Menu Item
CREATE TABLE IF NOT EXISTS menu_item (
    menu_item_id        BIGINT         NOT NULL AUTO_INCREMENT,
    item_code           VARCHAR(30)    NOT NULL,
    item_name           VARCHAR(120)   NOT NULL,
    category_id         BIGINT         NOT NULL,
    price               DECIMAL(10, 2) NOT NULL,
    dietary_label       ENUM('VEG', 'NON_VEG', 'VEGAN', 'GLUTEN_FREE', 'NONE') NOT NULL DEFAULT 'NONE',
    availability_status ENUM('AVAILABLE', 'UNAVAILABLE') NOT NULL DEFAULT 'AVAILABLE',
    CONSTRAINT pk_menu_item PRIMARY KEY (menu_item_id),
    CONSTRAINT uq_menu_item_code UNIQUE (item_code),
    CONSTRAINT chk_menu_item_price CHECK (price > 0),
    CONSTRAINT fk_menu_item_category FOREIGN KEY (category_id)
        REFERENCES menu_category (category_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    INDEX idx_menu_item_category (category_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Dining Table
CREATE TABLE IF NOT EXISTS dining_table (
    table_id         BIGINT      NOT NULL AUTO_INCREMENT,
    table_number     VARCHAR(20) NOT NULL,
    seating_capacity INT         NOT NULL,
    section_name     VARCHAR(60) NOT NULL,
    table_status     ENUM('AVAILABLE', 'OCCUPIED', 'RESERVED', 'INACTIVE') NOT NULL DEFAULT 'AVAILABLE',
    CONSTRAINT pk_dining_table PRIMARY KEY (table_id),
    CONSTRAINT uq_dining_table_number UNIQUE (table_number),
    CONSTRAINT chk_dining_table_capacity CHECK (seating_capacity BETWEEN 1 AND 20)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Customer
CREATE TABLE IF NOT EXISTS customer (
    customer_id   BIGINT       NOT NULL AUTO_INCREMENT,
    customer_name VARCHAR(120) NOT NULL,
    phone         VARCHAR(20)  NOT NULL,
    email         VARCHAR(150) NULL,
    notes         VARCHAR(500) NULL,
    CONSTRAINT pk_customer PRIMARY KEY (customer_id),
    CONSTRAINT uq_customer_phone UNIQUE (phone),
    CONSTRAINT uq_customer_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Reservation
CREATE TABLE IF NOT EXISTS reservation (
    reservation_id   BIGINT       NOT NULL AUTO_INCREMENT,
    reservation_code VARCHAR(30)  NOT NULL,
    customer_id      BIGINT       NOT NULL,
    table_id         BIGINT       NOT NULL,
    reservation_date DATE         NOT NULL,
    start_time       TIME         NOT NULL,
    end_time         TIME         NOT NULL,
    guest_count      INT          NOT NULL,
    status           ENUM('BOOKED', 'CHECKED_IN', 'COMPLETED', 'CANCELLED', 'NO_SHOW') NOT NULL DEFAULT 'BOOKED',
    special_request  VARCHAR(500) NULL,
    CONSTRAINT pk_reservation PRIMARY KEY (reservation_id),
    CONSTRAINT uq_reservation_code UNIQUE (reservation_code),
    CONSTRAINT chk_reservation_guests CHECK (guest_count >= 1),
    CONSTRAINT chk_reservation_time_window CHECK (end_time > start_time),
    CONSTRAINT fk_reservation_customer FOREIGN KEY (customer_id)
        REFERENCES customer (customer_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_reservation_table FOREIGN KEY (table_id)
        REFERENCES dining_table (table_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    INDEX idx_reservation_table_date_time (table_id, reservation_date, start_time),
    INDEX idx_reservation_customer (customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
