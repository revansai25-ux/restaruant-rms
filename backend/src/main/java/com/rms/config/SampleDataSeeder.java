package com.rms.config;

import com.rms.entity.AvailabilityStatus;
import com.rms.entity.Customer;
import com.rms.entity.DietaryLabel;
import com.rms.entity.DiningTable;
import com.rms.entity.MenuCategory;
import com.rms.entity.MenuItem;
import com.rms.entity.Reservation;
import com.rms.entity.ReservationStatus;
import com.rms.entity.TableStatus;
import com.rms.repository.CustomerRepository;
import com.rms.repository.DiningTableRepository;
import com.rms.repository.MenuCategoryRepository;
import com.rms.repository.MenuItemRepository;
import com.rms.repository.ReservationRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Optional idempotent seeder for fresh cloud deployments (e.g., Railway).
 * Enabled only when APP_SEED_SAMPLE_DATA=true and the database is empty.
 */
@Component
@ConditionalOnProperty(name = "app.seed-sample-data", havingValue = "true")
public class SampleDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SampleDataSeeder.class);
    private static final DateTimeFormatter CODE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final MenuCategoryRepository categoryRepository;
    private final MenuItemRepository menuItemRepository;
    private final DiningTableRepository tableRepository;
    private final CustomerRepository customerRepository;
    private final ReservationRepository reservationRepository;

    public SampleDataSeeder(
        MenuCategoryRepository categoryRepository,
        MenuItemRepository menuItemRepository,
        DiningTableRepository tableRepository,
        CustomerRepository customerRepository,
        ReservationRepository reservationRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.menuItemRepository = menuItemRepository;
        this.tableRepository = tableRepository;
        this.customerRepository = customerRepository;
        this.reservationRepository = reservationRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (categoryRepository.count() > 0 || tableRepository.count() > 0 || customerRepository.count() > 0) {
            log.info("Database already contains data; skipping sample data seeding.");
            return;
        }

        log.info("Seeding initial restaurant dataset (6 categories, 18 items, 10 tables, 10 customers, 16 reservations)...");

        MenuCategory c1 = categoryRepository.save(new MenuCategory(null, "Starters & Small Plates", "Artisanal appetizers, soups, and shareable small plates.", true));
        MenuCategory c2 = categoryRepository.save(new MenuCategory(null, "Main Course", "Signature grilled entrees, slow-cooked classics, and chef specials.", true));
        MenuCategory c3 = categoryRepository.save(new MenuCategory(null, "Wood-Fired Pizzas", "Hand-stretched sourdough pizzas baked in our oak-fired oven.", true));
        MenuCategory c4 = categoryRepository.save(new MenuCategory(null, "Pastas & Risotto", "Fresh house-made pasta and slow-simmered Carnaroli risotto.", true));
        MenuCategory c5 = categoryRepository.save(new MenuCategory(null, "Desserts", "House-crafted pastries, gelato, and classic Italian sweets.", true));
        MenuCategory c6 = categoryRepository.save(new MenuCategory(null, "Beverages", "Mocktails, freshly brewed coffees, artisanal teas, and cold-pressed juices.", true));

        menuItemRepository.saveAll(List.of(
            new MenuItem(null, "STR-001", "Roasted Tomato & Basil Bruschetta", c1, new BigDecimal("9.50"), DietaryLabel.VEGAN, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "STR-002", "Crispy Calamari with Lemon Aioli", c1, new BigDecimal("13.75"), DietaryLabel.NON_VEG, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "STR-003", "Truffle Wild Mushroom Soup", c1, new BigDecimal("10.25"), DietaryLabel.GLUTEN_FREE, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "MAIN-001", "Herb-Crusted Atlantic Salmon", c2, new BigDecimal("26.50"), DietaryLabel.GLUTEN_FREE, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "MAIN-002", "Chargrilled Ribeye Steak (300g)", c2, new BigDecimal("34.00"), DietaryLabel.NON_VEG, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "MAIN-003", "Stuffed Bell Peppers & Quinoa", c2, new BigDecimal("19.50"), DietaryLabel.VEGAN, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "MAIN-004", "Paneer Tikka Masala Platter", c2, new BigDecimal("21.00"), DietaryLabel.VEG, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "MAIN-005", "Slow-Braised Lamb Shank", c2, new BigDecimal("31.50"), DietaryLabel.NON_VEG, AvailabilityStatus.UNAVAILABLE),
            new MenuItem(null, "PIZ-001", "Margherita Classica", c3, new BigDecimal("15.50"), DietaryLabel.VEG, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "PIZ-002", "Smoked Pepperoni & Hot Honey", c3, new BigDecimal("18.75"), DietaryLabel.NON_VEG, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "PIZ-003", "Mediterranean Roasted Veggie Pizza", c3, new BigDecimal("17.25"), DietaryLabel.VEGAN, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "PAS-001", "Truffle Porcini Risotto", c4, new BigDecimal("22.50"), DietaryLabel.GLUTEN_FREE, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "PAS-002", "Penne Arrabbiata", c4, new BigDecimal("16.50"), DietaryLabel.VEGAN, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "PAS-003", "Braised Beef Ragu Pappardelle", c4, new BigDecimal("24.00"), DietaryLabel.NON_VEG, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "DES-001", "Classic Mascarpone Tiramisu", c5, new BigDecimal("9.75"), DietaryLabel.VEG, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "DES-002", "Dark Chocolate Lava Cake", c5, new BigDecimal("11.25"), DietaryLabel.VEG, AvailabilityStatus.UNAVAILABLE),
            new MenuItem(null, "BEV-001", "Sparkling Rosemary Citrus Cooler", c6, new BigDecimal("6.50"), DietaryLabel.VEGAN, AvailabilityStatus.AVAILABLE),
            new MenuItem(null, "BEV-002", "Double Espresso Macchiato", c6, new BigDecimal("4.75"), DietaryLabel.NONE, AvailabilityStatus.AVAILABLE)
        ));

        DiningTable t1 = tableRepository.save(new DiningTable(null, "T01", 2, "Window", TableStatus.AVAILABLE));
        DiningTable t2 = tableRepository.save(new DiningTable(null, "T02", 2, "Window", TableStatus.RESERVED));
        DiningTable t3 = tableRepository.save(new DiningTable(null, "T03", 4, "Main Hall", TableStatus.OCCUPIED));
        DiningTable t4 = tableRepository.save(new DiningTable(null, "T04", 4, "Main Hall", TableStatus.AVAILABLE));
        DiningTable t5 = tableRepository.save(new DiningTable(null, "T05", 4, "Main Hall", TableStatus.RESERVED));
        DiningTable t6 = tableRepository.save(new DiningTable(null, "T06", 6, "Main Hall", TableStatus.AVAILABLE));
        DiningTable t7 = tableRepository.save(new DiningTable(null, "T07", 6, "Patio", TableStatus.RESERVED));
        DiningTable t8 = tableRepository.save(new DiningTable(null, "T08", 8, "Patio", TableStatus.AVAILABLE));
        DiningTable t9 = tableRepository.save(new DiningTable(null, "T09", 12, "Private Dining", TableStatus.RESERVED));
        tableRepository.save(new DiningTable(null, "T10", 4, "Patio", TableStatus.INACTIVE));

        Customer u1 = customerRepository.save(new Customer(null, "Aarav Sharma", "9876543210", "aarav.sharma@example.com", "Prefers window seating; vegetarian."));
        Customer u2 = customerRepository.save(new Customer(null, "Maya Lin", "9876543211", "maya.lin@example.com", "Gluten-free dietary preference."));
        Customer u3 = customerRepository.save(new Customer(null, "Daniel Brooks", "9876543212", "daniel.brooks@example.com", "Regular weekend diner."));
        Customer u4 = customerRepository.save(new Customer(null, "Priya Nair", "9876543213", "priya.nair@example.com", "Celebrates family dinners at Private Dining."));
        Customer u5 = customerRepository.save(new Customer(null, "Lucas Fernandez", "9876543214", "lucas.f@example.com", "No tree nuts allergy."));
        Customer u6 = customerRepository.save(new Customer(null, "Hannah Abbott", "9876543215", "hannah.abbott@example.com", "Prefers quiet corner tables."));
        Customer u7 = customerRepository.save(new Customer(null, "Rohan Kulkarni", "9876543216", "rohan.k@example.com", "Corporate lunch host."));
        Customer u8 = customerRepository.save(new Customer(null, "Sophia Rossi", "9876543217", "sophia.rossi@example.com", "Vegan menu enthusiast."));
        Customer u9 = customerRepository.save(new Customer(null, "Noah Carter", "9876543218", null, "Walk-in converted regular; prefers SMS."));
        Customer u10 = customerRepository.save(new Customer(null, "Elena Petrova", "9876543219", "elena.petrova@example.com", "Requests high chair when visiting with family."));

        LocalDate today = LocalDate.now();
        LocalDate dMinus2 = today.minusDays(2);
        LocalDate dMinus1 = today.minusDays(1);
        LocalDate dPlus1 = today.plusDays(1);
        LocalDate dPlus2 = today.plusDays(2);
        LocalDate dPlus3 = today.plusDays(3);
        LocalDate dPlus4 = today.plusDays(4);

        reservationRepository.saveAll(List.of(
            new Reservation(null, code(dMinus2, 1), u1, t1, dMinus2, LocalTime.of(18, 0), LocalTime.of(19, 30), 2, ReservationStatus.COMPLETED, "Window table requested"),
            new Reservation(null, code(dMinus2, 2), u3, t4, dMinus2, LocalTime.of(19, 0), LocalTime.of(21, 0), 4, ReservationStatus.COMPLETED, "Anniversary dessert plate"),
            new Reservation(null, code(dMinus1, 1), u5, t6, dMinus1, LocalTime.of(12, 30), LocalTime.of(14, 0), 5, ReservationStatus.COMPLETED, "Nut-free kitchen note"),
            new Reservation(null, code(dMinus1, 2), u9, t2, dMinus1, LocalTime.of(20, 0), LocalTime.of(21, 30), 2, ReservationStatus.NO_SHOW, "No answer on confirmation call"),
            new Reservation(null, code(today, 1), u2, t1, today, LocalTime.of(12, 0), LocalTime.of(13, 30), 2, ReservationStatus.COMPLETED, "Gluten-free menu cards"),
            new Reservation(null, code(today, 2), u7, t3, today, LocalTime.of(13, 0), LocalTime.of(15, 0), 4, ReservationStatus.CHECKED_IN, "Business lunch near power outlet"),
            new Reservation(null, code(today, 3), u1, t2, today, LocalTime.of(18, 30), LocalTime.of(20, 0), 2, ReservationStatus.BOOKED, "Window view if possible"),
            new Reservation(null, code(today, 4), u6, t5, today, LocalTime.of(19, 0), LocalTime.of(20, 30), 3, ReservationStatus.BOOKED, "Quiet seating preferred"),
            new Reservation(null, code(today, 5), u8, t7, today, LocalTime.of(19, 30), LocalTime.of(21, 30), 5, ReservationStatus.BOOKED, "All-vegan tasting inquiry"),
            new Reservation(null, code(today, 6), u3, t4, today, LocalTime.of(18, 0), LocalTime.of(19, 30), 4, ReservationStatus.CANCELLED, "Rescheduled to tomorrow"),
            new Reservation(null, code(dPlus1, 1), u3, t4, dPlus1, LocalTime.of(18, 30), LocalTime.of(20, 30), 4, ReservationStatus.BOOKED, "Birthday candle on tiramisu"),
            new Reservation(null, code(dPlus1, 2), u4, t9, dPlus1, LocalTime.of(19, 0), LocalTime.of(22, 0), 10, ReservationStatus.BOOKED, "Private family dinner; custom menu"),
            new Reservation(null, code(dPlus2, 1), u10, t6, dPlus2, LocalTime.of(13, 0), LocalTime.of(14, 30), 5, ReservationStatus.BOOKED, "One high chair needed"),
            new Reservation(null, code(dPlus2, 2), u2, t1, dPlus2, LocalTime.of(19, 30), LocalTime.of(21, 0), 2, ReservationStatus.BOOKED, "Gluten-free bread basket"),
            new Reservation(null, code(dPlus3, 1), u5, t8, dPlus3, LocalTime.of(19, 0), LocalTime.of(21, 30), 7, ReservationStatus.BOOKED, "Outdoor heaters if chilly"),
            new Reservation(null, code(dPlus4, 1), u7, t5, dPlus4, LocalTime.of(12, 30), LocalTime.of(14, 0), 4, ReservationStatus.BOOKED, "Team luncheon")
        ));

        log.info("Sample data seeding completed.");
    }

    private String code(LocalDate date, int seq) {
        return String.format("RSV-%s-%04d", date.format(CODE_FMT), seq);
    }
}
