package com.rms.repository;

import static org.assertj.core.api.Assertions.assertThat;

import com.rms.entity.Customer;
import com.rms.entity.DiningTable;
import com.rms.entity.Reservation;
import com.rms.entity.ReservationStatus;
import com.rms.entity.TableStatus;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

@DataJpaTest
@ActiveProfiles("test")
class ReservationRepositoryDataJpaTest {

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private DiningTableRepository tableRepository;

    @Autowired
    private CustomerRepository customerRepository;

    private Customer customer;
    private DiningTable smallTable;
    private DiningTable mediumTable;
    private DiningTable inactiveTable;
    private LocalDate bookingDate;

    @BeforeEach
    void setUp() {
        bookingDate = LocalDate.now().plusDays(2);
        customer = customerRepository.save(
            new Customer(null, "Test Diner", "9123456780", "diner@example.com", null)
        );
        smallTable = tableRepository.save(
            new DiningTable(null, "T1", 2, "Window", TableStatus.AVAILABLE)
        );
        mediumTable = tableRepository.save(
            new DiningTable(null, "T2", 6, "Main Hall", TableStatus.AVAILABLE)
        );
        inactiveTable = tableRepository.save(
            new DiningTable(null, "T3", 6, "Patio", TableStatus.INACTIVE)
        );
    }

    @Test
    @DisplayName("Overlap query detects overlapping intervals, allows touching edges, ignores cancelled and self")
    void overlapQueryBehavior() {
        Reservation existing = reservationRepository.save(
            new Reservation(
                null, "RSV-TEST-0001", customer, mediumTable,
                bookingDate, LocalTime.of(18, 0), LocalTime.of(20, 0),
                4, ReservationStatus.BOOKED, null
            )
        );

        // Partial overlap -> true
        assertThat(reservationRepository.existsOverlappingReservation(
            mediumTable.getTableId(), bookingDate, LocalTime.of(19, 0), LocalTime.of(21, 0), null
        )).isTrue();

        // Touching right edge (20:00-21:30) -> false (allowed)
        assertThat(reservationRepository.existsOverlappingReservation(
            mediumTable.getTableId(), bookingDate, LocalTime.of(20, 0), LocalTime.of(21, 30), null
        )).isFalse();

        // Touching left edge (16:30-18:00) -> false (allowed)
        assertThat(reservationRepository.existsOverlappingReservation(
            mediumTable.getTableId(), bookingDate, LocalTime.of(16, 30), LocalTime.of(18, 0), null
        )).isFalse();

        // Excluding self during update -> false
        assertThat(reservationRepository.existsOverlappingReservation(
            mediumTable.getTableId(), bookingDate, LocalTime.of(18, 30), LocalTime.of(20, 30),
            existing.getReservationId()
        )).isFalse();

        // Cancelling frees the slot -> false
        existing.setStatus(ReservationStatus.CANCELLED);
        reservationRepository.saveAndFlush(existing);

        assertThat(reservationRepository.existsOverlappingReservation(
            mediumTable.getTableId(), bookingDate, LocalTime.of(18, 30), LocalTime.of(19, 30), null
        )).isFalse();
    }

    @Test
    @DisplayName("Availability query excludes inactive, under-capacity, and overlapping booked tables")
    void availabilityQueryFiltersProperly() {
        reservationRepository.save(
            new Reservation(
                null, "RSV-TEST-0002", customer, mediumTable,
                bookingDate, LocalTime.of(19, 0), LocalTime.of(21, 0),
                4, ReservationStatus.BOOKED, null
            )
        );

        // For 4 guests during 19:30-20:30: smallTable (cap 2), mediumTable (booked), inactiveTable (INACTIVE) -> none
        List<DiningTable> none = tableRepository.findAvailableTables(
            bookingDate, LocalTime.of(19, 30), LocalTime.of(20, 30), 4, null
        );
        assertThat(none).isEmpty();

        // For 2 guests during 19:30-20:30: smallTable is free
        List<DiningTable> twoGuests = tableRepository.findAvailableTables(
            bookingDate, LocalTime.of(19, 30), LocalTime.of(20, 30), 2, null
        );
        assertThat(twoGuests).extracting(DiningTable::getTableNumber).containsExactly("T1");

        // For 4 guests at non-overlapping slot 17:00-18:30: mediumTable is free, inactiveTable still excluded
        List<DiningTable> earlierSlot = tableRepository.findAvailableTables(
            bookingDate, LocalTime.of(17, 0), LocalTime.of(18, 30), 4, null
        );
        assertThat(earlierSlot).extracting(DiningTable::getTableNumber).containsExactly("T2");
    }
}
