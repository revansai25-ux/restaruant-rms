package com.rms.dto.request;

import com.rms.entity.AvailabilityStatus;
import com.rms.entity.DietaryLabel;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record MenuItemRequest(
    @NotBlank(message = "Item code is required")
    @Size(min = 2, max = 30, message = "Item code must be between 2 and 30 characters")
    String itemCode,

    @NotBlank(message = "Item name is required")
    @Size(min = 2, max = 120, message = "Item name must be between 2 and 120 characters")
    String itemName,

    @NotNull(message = "Category is required")
    Long categoryId,

    @NotNull(message = "Price is required")
    @DecimalMin(value = "0.01", message = "Price must be greater than 0")
    @Digits(integer = 8, fraction = 2, message = "Price must have at most 8 integer digits and 2 decimals")
    BigDecimal price,

    @NotNull(message = "Dietary label is required")
    DietaryLabel dietaryLabel,

    @NotNull(message = "Availability status is required")
    AvailabilityStatus availabilityStatus
) {
}
