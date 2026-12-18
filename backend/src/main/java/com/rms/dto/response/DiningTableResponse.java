package com.rms.dto.response;

import com.rms.entity.TableStatus;

public record DiningTableResponse(
    Long tableId,
    String tableNumber,
    Integer seatingCapacity,
    String sectionName,
    TableStatus tableStatus
) {
}
