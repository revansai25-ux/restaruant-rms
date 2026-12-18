package com.rms.repository;

import com.rms.entity.Reservation;
import com.rms.entity.ReservationStatus;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    boolean existsByReservationCodeIgnoreCase(String reservationCode);

    @EntityGraph(attributePaths = {"customer", "diningTable"})
    Optional<Reservation> findWithDetailsByReservationId(Long reservationId);

    @Query("""
        SELECT COUNT(r) > 0 FROM Reservation r
        WHERE r.diningTable.tableId = :tableId
          AND r.reservationDate = :date
          AND r.status <> com.rms.entity.ReservationStatus.CANCELLED
          AND r.startTime < :endTime
          AND r.endTime > :startTime
          AND (:excludeReservationId IS NULL OR r.reservationId <> :excludeReservationId)
        """)
    boolean existsOverlappingReservation(
        @Param("tableId") Long tableId,
        @Param("date") LocalDate date,
        @Param("startTime") LocalTime startTime,
        @Param("endTime") LocalTime endTime,
        @Param("excludeReservationId") Long excludeReservationId
    );

    @Query("""
        SELECT COUNT(r) > 0 FROM Reservation r
        WHERE r.diningTable.tableId = :tableId
          AND r.status <> com.rms.entity.ReservationStatus.CANCELLED
          AND (r.reservationDate > :today
               OR (r.reservationDate = :today AND r.endTime > :now))
        """)
    boolean existsFutureNonCancelledByTable(
        @Param("tableId") Long tableId,
        @Param("today") LocalDate today,
        @Param("now") LocalTime now
    );

    @Query("""
        SELECT COUNT(r) > 0 FROM Reservation r
        WHERE r.customer.customerId = :customerId
          AND r.status <> com.rms.entity.ReservationStatus.CANCELLED
          AND (r.reservationDate > :today
               OR (r.reservationDate = :today AND r.endTime > :now))
        """)
    boolean existsFutureNonCancelledByCustomer(
        @Param("customerId") Long customerId,
        @Param("today") LocalDate today,
        @Param("now") LocalTime now
    );

    boolean existsByDiningTableTableId(Long tableId);

    boolean existsByCustomerCustomerId(Long customerId);

    boolean existsByDiningTableTableIdAndStatusAndReservationIdNot(
        Long tableId,
        ReservationStatus status,
        Long reservationId
    );

    long countByReservationDate(LocalDate reservationDate);

    long countByReservationDateAndStatus(LocalDate reservationDate, ReservationStatus status);

    @EntityGraph(attributePaths = {"customer", "diningTable"})
    @Query("""
        SELECT r FROM Reservation r
        WHERE (:q IS NULL OR :q = ''
               OR LOWER(r.reservationCode) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(r.customer.customerName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(r.customer.phone) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(r.diningTable.tableNumber) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:date IS NULL OR r.reservationDate = :date)
          AND (:status IS NULL OR r.status = :status)
          AND (:tableId IS NULL OR r.diningTable.tableId = :tableId)
          AND (:customerId IS NULL OR r.customer.customerId = :customerId)
        """)
    Page<Reservation> search(
        @Param("q") String q,
        @Param("date") LocalDate date,
        @Param("status") ReservationStatus status,
        @Param("tableId") Long tableId,
        @Param("customerId") Long customerId,
        Pageable pageable
    );

    @EntityGraph(attributePaths = {"customer", "diningTable"})
    List<Reservation> findByCustomerCustomerIdOrderByReservationDateDescStartTimeDesc(Long customerId);

    @EntityGraph(attributePaths = {"customer", "diningTable"})
    List<Reservation> findByReservationDateOrderByStartTimeAsc(LocalDate reservationDate);

    @EntityGraph(attributePaths = {"customer", "diningTable"})
    @Query("""
        SELECT r FROM Reservation r
        WHERE r.status IN (com.rms.entity.ReservationStatus.BOOKED, com.rms.entity.ReservationStatus.CHECKED_IN)
          AND (r.reservationDate > :today
               OR (r.reservationDate = :today AND r.endTime >= :now))
        ORDER BY r.reservationDate ASC, r.startTime ASC
        """)
    List<Reservation> findUpcomingReservations(
        @Param("today") LocalDate today,
        @Param("now") LocalTime now,
        Pageable pageable
    );

    @Query("""
        SELECT MAX(r.reservationCode) FROM Reservation r
        WHERE r.reservationCode LIKE CONCAT(:prefix, '%')
        """)
    Optional<String> findMaxReservationCodeWithPrefix(@Param("prefix") String prefix);
}
