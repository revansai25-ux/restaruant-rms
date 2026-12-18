package com.rms.dto.request;

import com.rms.entity.ReservationStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;

public record ReservationRequest(
    @NotNull(message = "Customer is required")
    Long customerId,

    @NotNull(message = "Dining table is required")
    Long tableId,

    @NotNull(message = "Reservation date is required")
    LocalDate reservationDate,

    @NotNull(message = "Start time is required")
    LocalTime startTime,

    @NotNull(message = "End time is required")
    LocalTime endTime,

    @NotNull(message = "Guest count is required")
    @Min(value = 1, message = "Guest count must be at least 1")
    @Max(value = 20, message = "Guest count cannot exceed 20")
    Integer guestCount,

    ReservationStatus status,

    @Size(max = 500, message = "Special request must not exceed 500 characters")
    String specialRequest
) {
}
