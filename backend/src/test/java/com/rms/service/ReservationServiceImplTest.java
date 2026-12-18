package com.rms.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.rms.dto.request.ReservationRequest;
import com.rms.dto.response.ReservationResponse;
import com.rms.entity.Customer;
import com.rms.entity.DiningTable;
import com.rms.entity.Reservation;
import com.rms.entity.ReservationStatus;
import com.rms.entity.TableStatus;
import com.rms.exception.BusinessRuleException;
import com.rms.exception.ConflictException;
import com.rms.mapper.EntityMapper;
import com.rms.repository.CustomerRepository;
import com.rms.repository.DiningTableRepository;
import com.rms.repository.ReservationRepository;
import com.rms.service.impl.ReservationServiceImpl;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ReservationServiceImplTest {

    private static final LocalDate FIXED_TODAY = LocalDate.of(2026, 12, 18);
    private static final Clock FIXED_CLOCK = Clock.fixed(
        Instant.parse("2026-12-18T10:00:00Z"),
        ZoneId.of("UTC")
    );

    @Mock
    private ReservationRepository reservationRepository;

    @Mock
    private CustomerRepository customerRepository;

    @Mock
    private DiningTableRepository tableRepository;

    private ReservationServiceImpl reservationService;
    private Customer customer;
    private DiningTable table;

    @BeforeEach
    void setUp() {
        reservationService = new ReservationServiceImpl(
            reservationRepository,
            customerRepository,
            tableRepository,
            new EntityMapper(),
            FIXED_CLOCK
        );
        customer = new Customer(1L, "Aarav Sharma", "9876543210", "aarav@example.com", null);
        table = new DiningTable(1L, "T04", 4, "Main Hall", TableStatus.AVAILABLE);
    }

    @Test
    @DisplayName("Rule 1: Reject overlapping reservation on create with 409 ConflictException")
    void createRejectsOverlappingReservation() {
        ReservationRequest req = new ReservationRequest(
            1L, 1L, FIXED_TODAY.plusDays(1), LocalTime.of(19, 0), LocalTime.of(20, 30), 4, null, null
        );
        when(customerRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(tableRepository.findById(1L)).thenReturn(Optional.of(table));
        when(reservationRepository.existsOverlappingReservation(
            1L, FIXED_TODAY.plusDays(1), LocalTime.of(19, 0), LocalTime.of(20, 30), null
        )).thenReturn(true);

        assertThatThrownBy(() -> reservationService.create(req))
            .isInstanceOf(ConflictException.class)
            .hasMessageContaining("overlapping reservation");
    }

    @Test
    @DisplayName("Rule 1 (Update): Overlap check excludes the reservation being edited")
    void updateExcludesSelfFromOverlapCheck() {
        Reservation existing = new Reservation(
            42L, "RSV-20261219-0001", customer, table,
            FIXED_TODAY.plusDays(1), LocalTime.of(18, 0), LocalTime.of(19, 30),
            2, ReservationStatus.BOOKED, null
        );
        ReservationRequest req = new ReservationRequest(
            1L, 1L, FIXED_TODAY.plusDays(1), LocalTime.of(18, 30), LocalTime.of(20, 0),
            4, ReservationStatus.BOOKED, "Updated time"
        );

        when(reservationRepository.findWithDetailsByReservationId(42L)).thenReturn(Optional.of(existing));
        when(customerRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(tableRepository.findById(1L)).thenReturn(Optional.of(table));
        when(reservationRepository.existsOverlappingReservation(
            1L, FIXED_TODAY.plusDays(1), LocalTime.of(18, 30), LocalTime.of(20, 0), 42L
        )).thenReturn(false);
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(inv -> inv.getArgument(0));

        ReservationResponse updated = reservationService.update(42L, req);

        assertThat(updated.guestCount()).isEqualTo(4);
        assertThat(updated.startTime()).isEqualTo(LocalTime.of(18, 30));
        verify(reservationRepository).existsOverlappingReservation(
            eq(1L), eq(FIXED_TODAY.plusDays(1)), eq(LocalTime.of(18, 30)), eq(LocalTime.of(20, 0)), eq(42L)
        );
    }

    @Test
    @DisplayName("Rule 2: Reject booking when guestCount exceeds table seatingCapacity (422)")
    void createRejectsOverCapacity() {
        ReservationRequest req = new ReservationRequest(
            1L, 1L, FIXED_TODAY.plusDays(1), LocalTime.of(18, 0), LocalTime.of(19, 30), 6, null, null
        );
        when(customerRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(tableRepository.findById(1L)).thenReturn(Optional.of(table));

        assertThatThrownBy(() -> reservationService.create(req))
            .isInstanceOf(BusinessRuleException.class)
            .hasMessageContaining("exceeds table");
    }

    @Test
    @DisplayName("Rule 3: Reject reservation with past date or endTime <= startTime (422)")
    void createRejectsPastDateAndInvalidTimeWindow() {
        ReservationRequest pastDate = new ReservationRequest(
            1L, 1L, FIXED_TODAY.minusDays(1), LocalTime.of(18, 0), LocalTime.of(19, 0), 2, null, null
        );
        assertThatThrownBy(() -> reservationService.create(pastDate))
            .isInstanceOf(BusinessRuleException.class)
            .hasMessageContaining("past");

        ReservationRequest invalidTimes = new ReservationRequest(
            1L, 1L, FIXED_TODAY.plusDays(1), LocalTime.of(20, 0), LocalTime.of(19, 0), 2, null, null
        );
        assertThatThrownBy(() -> reservationService.create(invalidTimes))
            .isInstanceOf(BusinessRuleException.class)
            .hasMessageContaining("End time must be after start time");
    }

    @Test
    @DisplayName("Rule 4: Reject booking on INACTIVE dining table (422)")
    void createRejectsInactiveTable() {
        table.setTableStatus(TableStatus.INACTIVE);
        ReservationRequest req = new ReservationRequest(
            1L, 1L, FIXED_TODAY.plusDays(1), LocalTime.of(18, 0), LocalTime.of(19, 30), 2, null, null
        );
        when(customerRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(tableRepository.findById(1L)).thenReturn(Optional.of(table));

        assertThatThrownBy(() -> reservationService.create(req))
            .isInstanceOf(BusinessRuleException.class)
            .hasMessageContaining("INACTIVE");
    }

    @Test
    @DisplayName("Rule 7: Cancelling a reservation sets status CANCELLED and frees table")
    void cancelSetsCancelledAndFreesTable() {
        table.setTableStatus(TableStatus.RESERVED);
        Reservation booking = new Reservation(
            10L, "RSV-20261218-0001", customer, table,
            FIXED_TODAY, LocalTime.of(18, 0), LocalTime.of(19, 30),
            2, ReservationStatus.BOOKED, null
        );
        when(reservationRepository.findWithDetailsByReservationId(10L)).thenReturn(Optional.of(booking));
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(inv -> inv.getArgument(0));
        when(reservationRepository.existsByDiningTableTableIdAndStatusAndReservationIdNot(
            1L, ReservationStatus.CHECKED_IN, 10L
        )).thenReturn(false);

        ReservationResponse cancelled = reservationService.cancel(10L);

        assertThat(cancelled.status()).isEqualTo(ReservationStatus.CANCELLED);
        assertThat(table.getTableStatus()).isEqualTo(TableStatus.AVAILABLE);
    }

    @Test
    @DisplayName("Rule 8: Check-in allowed ONLY for BOOKED reservations on current date")
    void checkInEnforcesBookedStatusAndCurrentDate() {
        Reservation futureBooking = new Reservation(
            11L, "RSV-20261219-0001", customer, table,
            FIXED_TODAY.plusDays(1), LocalTime.of(18, 0), LocalTime.of(19, 30),
            2, ReservationStatus.BOOKED, null
        );
        when(reservationRepository.findWithDetailsByReservationId(11L)).thenReturn(Optional.of(futureBooking));

        assertThatThrownBy(() -> reservationService.checkIn(11L))
            .isInstanceOf(BusinessRuleException.class)
            .hasMessageContaining("only allowed on the reservation date");

        Reservation todayBooking = new Reservation(
            12L, "RSV-20261218-0002", customer, table,
            FIXED_TODAY, LocalTime.of(18, 0), LocalTime.of(19, 30),
            2, ReservationStatus.BOOKED, null
        );
        when(reservationRepository.findWithDetailsByReservationId(12L)).thenReturn(Optional.of(todayBooking));
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(inv -> inv.getArgument(0));

        ReservationResponse checkedIn = reservationService.checkIn(12L);
        assertThat(checkedIn.status()).isEqualTo(ReservationStatus.CHECKED_IN);
        assertThat(table.getTableStatus()).isEqualTo(TableStatus.OCCUPIED);
    }

    @Test
    @DisplayName("Complete transitions CHECKED_IN reservation to COMPLETED and frees table")
    void completeTransitionsCheckedInToCompleted() {
        table.setTableStatus(TableStatus.OCCUPIED);
        Reservation checkedIn = new Reservation(
            13L, "RSV-20261218-0003", customer, table,
            FIXED_TODAY, LocalTime.of(12, 0), LocalTime.of(13, 30),
            2, ReservationStatus.CHECKED_IN, null
        );
        when(reservationRepository.findWithDetailsByReservationId(13L)).thenReturn(Optional.of(checkedIn));
        when(reservationRepository.existsByDiningTableTableIdAndStatusAndReservationIdNot(
            1L, ReservationStatus.CHECKED_IN, 13L
        )).thenReturn(false);
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(inv -> inv.getArgument(0));

        ReservationResponse completed = reservationService.complete(13L);
        assertThat(completed.status()).isEqualTo(ReservationStatus.COMPLETED);
        assertThat(table.getTableStatus()).isEqualTo(TableStatus.AVAILABLE);
    }
}
