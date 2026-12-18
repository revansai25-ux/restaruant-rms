package com.rms.dto.response;

public record CustomerResponse(
    Long customerId,
    String customerName,
    String phone,
    String email,
    String notes
) {
}
