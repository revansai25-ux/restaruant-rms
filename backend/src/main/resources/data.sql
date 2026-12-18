-- ============================================================================
-- Restaurant Table Reservation and Menu Management System (RMS)
-- Seed Data: 6 categories, 18 menu items, 10 tables, 10 customers, 16 reservations
-- Uses relative dates (CURDATE()) so Dashboard KPIs and upcoming bookings
-- always contain realistic live data regardless of evaluation date.
-- ============================================================================

USE restaurant_rms;

-- 1. Menu Categories (6)
INSERT IGNORE INTO menu_category (category_id, category_name, description, active) VALUES
(1, 'Starters & Small Plates', 'Artisanal appetizers, soups, and shareable small plates.', TRUE),
(2, 'Main Course', 'Signature grilled entrees, slow-cooked classics, and chef specials.', TRUE),
(3, 'Wood-Fired Pizzas', 'Hand-stretched sourdough pizzas baked in our oak-fired oven.', TRUE),
(4, 'Pastas & Risotto', 'Fresh house-made pasta and slow-simmered Carnaroli risotto.', TRUE),
(5, 'Desserts', 'House-crafted pastries, gelato, and classic Italian sweets.', TRUE),
(6, 'Beverages', 'Mocktails, freshly brewed coffees, artisanal teas, and cold-pressed juices.', TRUE);

-- 2. Menu Items (18)
INSERT IGNORE INTO menu_item (menu_item_id, item_code, item_name, category_id, price, dietary_label, availability_status) VALUES
(1,  'STR-001', 'Roasted Tomato & Basil Bruschetta',    1,  9.50, 'VEGAN',       'AVAILABLE'),
(2,  'STR-002', 'Crispy Calamari with Lemon Aioli',     1, 13.75, 'NON_VEG',     'AVAILABLE'),
(3,  'STR-003', 'Truffle Wild Mushroom Soup',           1, 10.25, 'GLUTEN_FREE', 'AVAILABLE'),
(4,  'MAIN-001', 'Herb-Crusted Atlantic Salmon',        2, 26.50, 'GLUTEN_FREE', 'AVAILABLE'),
(5,  'MAIN-002', 'Chargrilled Ribeye Steak (300g)',     2, 34.00, 'NON_VEG',     'AVAILABLE'),
(6,  'MAIN-003', 'Stuffed Bell Peppers & Quinoa',       2, 19.50, 'VEGAN',       'AVAILABLE'),
(7,  'MAIN-004', 'Paneer Tikka Masala Platter',         2, 21.00, 'VEG',         'AVAILABLE'),
(8,  'MAIN-005', 'Slow-Braised Lamb Shank',             2, 31.50, 'NON_VEG',     'UNAVAILABLE'),
(9,  'PIZ-001', 'Margherita Classica',                  3, 15.50, 'VEG',         'AVAILABLE'),
(10, 'PIZ-002', 'Smoked Pepperoni & Hot Honey',         3, 18.75, 'NON_VEG',     'AVAILABLE'),
(11, 'PIZ-003', 'Mediterranean Roasted Veggie Pizza',   3, 17.25, 'VEGAN',       'AVAILABLE'),
(12, 'PAS-001', 'Truffle Porcini Risotto',              4, 22.50, 'GLUTEN_FREE', 'AVAILABLE'),
(13, 'PAS-002', 'Penne Arrabbiata',                     4, 16.50, 'VEGAN',       'AVAILABLE'),
(14, 'PAS-003', 'Braised Beef Ragù Pappardelle',        4, 24.00, 'NON_VEG',     'AVAILABLE'),
(15, 'DES-001', 'Classic Mascarpone Tiramisu',          5,  9.75, 'VEG',         'AVAILABLE'),
(16, 'DES-002', 'Dark Chocolate Lava Cake',             5, 11.25, 'VEG',         'UNAVAILABLE'),
(17, 'BEV-001', 'Sparkling Rosemary Citrus Cooler',     6,  6.50, 'VEGAN',       'AVAILABLE'),
(18, 'BEV-002', 'Double Espresso Macchiato',            6,  4.75, 'NONE',        'AVAILABLE');

-- 3. Dining Tables (10)
INSERT IGNORE INTO dining_table (table_id, table_number, seating_capacity, section_name, table_status) VALUES
(1,  'T01',  2, 'Window',         'AVAILABLE'),
(2,  'T02',  2, 'Window',         'RESERVED'),
(3,  'T03',  4, 'Main Hall',      'OCCUPIED'),
(4,  'T04',  4, 'Main Hall',      'AVAILABLE'),
(5,  'T05',  4, 'Main Hall',      'RESERVED'),
(6,  'T06',  6, 'Main Hall',      'AVAILABLE'),
(7,  'T07',  6, 'Patio',          'RESERVED'),
(8,  'T08',  8, 'Patio',          'AVAILABLE'),
(9,  'T09', 12, 'Private Dining', 'RESERVED'),
(10, 'T10',  4, 'Patio',          'INACTIVE');

-- 4. Customers (10)
INSERT IGNORE INTO customer (customer_id, customer_name, phone, email, notes) VALUES
(1,  'Aarav Sharma',      '9876543210', 'aarav.sharma@example.com',    'Prefers window seating; vegetarian.'),
(2,  'Maya Lin',          '9876543211', 'maya.lin@example.com',        'Gluten-free dietary preference.'),
(3,  'Daniel Brooks',     '9876543212', 'daniel.brooks@example.com',   'Regular weekend diner.'),
(4,  'Priya Nair',        '9876543213', 'priya.nair@example.com',      'Celebrates family dinners at Private Dining.'),
(5,  'Lucas Fernandez',   '9876543214', 'lucas.f@example.com',         'No tree nuts allergy.'),
(6,  'Hannah Abbott',     '9876543215', 'hannah.abbott@example.com',   'Prefers quiet corner tables.'),
(7,  'Rohan Kulkarni',    '9876543216', 'rohan.k@example.com',         'Corporate lunch host.'),
(8,  'Sophia Rossi',      '9876543217', 'sophia.rossi@example.com',    'Vegan menu enthusiast.'),
(9,  'Noah Carter',       '9876543218', NULL,                          'Walk-in converted regular; prefers SMS.'),
(10, 'Elena Petrova',     '9876543219', 'elena.petrova@example.com',   'Requests high chair when visiting with family.');

-- 5. Reservations (16)
-- Mix of past COMPLETED/NO_SHOW, today's COMPLETED/CHECKED_IN/BOOKED/CANCELLED,
-- and future BOOKED reservations with strictly non-overlapping intervals per table.
INSERT IGNORE INTO reservation (reservation_id, reservation_code, customer_id, table_id, reservation_date, start_time, end_time, guest_count, status, special_request) VALUES
-- Past reservations (-2 days and -1 day)
(1,  CONCAT('RSV-', DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '%Y%m%d'), '-0001'), 1, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '18:00:00', '19:30:00', 2, 'COMPLETED',  'Window table requested'),
(2,  CONCAT('RSV-', DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '%Y%m%d'), '-0002'), 3, 4, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '19:00:00', '21:00:00', 4, 'COMPLETED',  'Anniversary dessert plate'),
(3,  CONCAT('RSV-', DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '%Y%m%d'), '-0001'), 5, 6, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '12:30:00', '14:00:00', 5, 'COMPLETED',  'Nut-free kitchen note'),
(4,  CONCAT('RSV-', DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '%Y%m%d'), '-0002'), 9, 2, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '20:00:00', '21:30:00', 2, 'NO_SHOW',    'No answer on confirmation call'),

-- Today's reservations (6 across lunch & dinner)
(5,  CONCAT('RSV-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-0001'), 2, 1, CURDATE(), '12:00:00', '13:30:00', 2, 'COMPLETED',  'Gluten-free menu cards'),
(6,  CONCAT('RSV-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-0002'), 7, 3, CURDATE(), '13:00:00', '15:00:00', 4, 'CHECKED_IN', 'Business lunch near power outlet'),
(7,  CONCAT('RSV-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-0003'), 1, 2, CURDATE(), '18:30:00', '20:00:00', 2, 'BOOKED',     'Window view if possible'),
(8,  CONCAT('RSV-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-0004'), 6, 5, CURDATE(), '19:00:00', '20:30:00', 3, 'BOOKED',     'Quiet seating preferred'),
(9,  CONCAT('RSV-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-0005'), 8, 7, CURDATE(), '19:30:00', '21:30:00', 5, 'BOOKED',     'All-vegan tasting inquiry'),
(10, CONCAT('RSV-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-0006'), 3, 4, CURDATE(), '18:00:00', '19:30:00', 4, 'CANCELLED',  'Rescheduled to tomorrow'),

-- Upcoming future reservations (+1 to +4 days)
(11, CONCAT('RSV-', DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '%Y%m%d'), '-0001'), 3, 4, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '18:30:00', '20:30:00', 4,  'BOOKED', 'Birthday candle on tiramisu'),
(12, CONCAT('RSV-', DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '%Y%m%d'), '-0002'), 4, 9, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '19:00:00', '22:00:00', 10, 'BOOKED', 'Private family dinner; custom menu'),
(13, CONCAT('RSV-', DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL 2 DAY), '%Y%m%d'), '-0001'), 10, 6, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '13:00:00', '14:30:00', 5, 'BOOKED', 'One high chair needed'),
(14, CONCAT('RSV-', DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL 2 DAY), '%Y%m%d'), '-0002'), 2, 1, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '19:30:00', '21:00:00', 2,  'BOOKED', 'Gluten-free bread basket'),
(15, CONCAT('RSV-', DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL 3 DAY), '%Y%m%d'), '-0001'), 5, 8, DATE_ADD(CURDATE(), INTERVAL 3 DAY), '19:00:00', '21:30:00', 7,  'BOOKED', 'Outdoor heaters if chilly'),
(16, CONCAT('RSV-', DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL 4 DAY), '%Y%m%d'), '-0001'), 7, 5, DATE_ADD(CURDATE(), INTERVAL 4 DAY), '12:30:00', '14:00:00', 4,  'BOOKED', 'Team luncheon');
