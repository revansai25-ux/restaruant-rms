package com.rms.repository;

import com.rms.entity.DiningTable;
import com.rms.entity.TableStatus;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DiningTableRepository extends JpaRepository<DiningTable, Long> {

    boolean existsByTableNumberIgnoreCase(String tableNumber);

    boolean existsByTableNumberIgnoreCaseAndTableIdNot(String tableNumber, Long tableId);

    long countByTableStatus(TableStatus tableStatus);

    @Query("""
        SELECT t FROM DiningTable t
        WHERE (:q IS NULL OR :q = ''
               OR LOWER(t.tableNumber) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(t.sectionName) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:status IS NULL OR t.tableStatus = :status)
          AND (:minCapacity IS NULL OR t.seatingCapacity >= :minCapacity)
        """)
    Page<DiningTable> search(
        @Param("q") String q,
        @Param("status") TableStatus status,
        @Param("minCapacity") Integer minCapacity,
        Pageable pageable
    );

    @Query("""
        SELECT t FROM DiningTable t
        WHERE t.tableStatus <> com.rms.entity.TableStatus.INACTIVE
          AND t.seatingCapacity >= :guests
          AND NOT EXISTS (
              SELECT r FROM Reservation r
              WHERE r.diningTable.tableId = t.tableId
                AND r.reservationDate = :date
                AND r.status <> com.rms.entity.ReservationStatus.CANCELLED
                AND r.startTime < :endTime
                AND r.endTime > :startTime
                AND (:excludeReservationId IS NULL OR r.reservationId <> :excludeReservationId)
          )
        ORDER BY t.seatingCapacity ASC, t.tableNumber ASC
        """)
    List<DiningTable> findAvailableTables(
        @Param("date") LocalDate date,
        @Param("startTime") LocalTime startTime,
        @Param("endTime") LocalTime endTime,
        @Param("guests") Integer guests,
        @Param("excludeReservationId") Long excludeReservationId
    );
}
