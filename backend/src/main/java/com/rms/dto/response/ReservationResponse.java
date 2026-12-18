package com.rms.dto.response;

import com.rms.entity.ReservationStatus;
import java.time.LocalDate;
import java.time.LocalTime;

public record ReservationResponse(
    Long reservationId,
    String reservationCode,
    Long customerId,
    String customerName,
    String customerPhone,
    Long tableId,
    String tableNumber,
    String tableSection,
    Integer tableCapacity,
    LocalDate reservationDate,
    LocalTime startTime,
    LocalTime endTime,
    Integer guestCount,
    ReservationStatus status,
    String specialRequest
) {
}
