package com.rms.dto.response;

import com.rms.entity.AvailabilityStatus;
import com.rms.entity.DietaryLabel;
import java.math.BigDecimal;

public record MenuItemResponse(
    Long menuItemId,
    String itemCode,
    String itemName,
    Long categoryId,
    String categoryName,
    boolean categoryActive,
    BigDecimal price,
    DietaryLabel dietaryLabel,
    AvailabilityStatus availabilityStatus
) {
}
