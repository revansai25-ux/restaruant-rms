package com.rms.dto.request;

import com.rms.entity.TableStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record DiningTableRequest(
    @NotBlank(message = "Table number is required")
    @Size(min = 1, max = 20, message = "Table number must be between 1 and 20 characters")
    String tableNumber,

    @NotNull(message = "Seating capacity is required")
    @Min(value = 1, message = "Seating capacity must be at least 1")
    @Max(value = 20, message = "Seating capacity cannot exceed 20")
    Integer seatingCapacity,

    @NotBlank(message = "Section name is required")
    @Size(min = 2, max = 60, message = "Section name must be between 2 and 60 characters")
    String sectionName,

    @NotNull(message = "Table status is required")
    TableStatus tableStatus
) {
}
