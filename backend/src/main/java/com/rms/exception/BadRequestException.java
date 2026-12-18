package com.rms.exception;

import com.rms.dto.response.ApiErrorResponse.FieldErrorDetail;
import java.util.List;

public class BadRequestException extends RuntimeException {

    private final List<FieldErrorDetail> fieldErrors;

    public BadRequestException(String message) {
        super(message);
        this.fieldErrors = List.of();
    }

    public BadRequestException(String message, String field, String fieldMessage) {
        super(message);
        this.fieldErrors = List.of(new FieldErrorDetail(field, fieldMessage));
    }

    public List<FieldErrorDetail> getFieldErrors() {
        return fieldErrors;
    }
}
