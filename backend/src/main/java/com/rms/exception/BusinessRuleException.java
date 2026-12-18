package com.rms.exception;

import com.rms.dto.response.ApiErrorResponse.FieldErrorDetail;
import java.util.List;

public class BusinessRuleException extends RuntimeException {

    private final List<FieldErrorDetail> fieldErrors;

    public BusinessRuleException(String message) {
        super(message);
        this.fieldErrors = List.of();
    }

    public BusinessRuleException(String message, String field, String fieldMessage) {
        super(message);
        this.fieldErrors = List.of(new FieldErrorDetail(field, fieldMessage));
    }

    public BusinessRuleException(String message, List<FieldErrorDetail> fieldErrors) {
        super(message);
        this.fieldErrors = fieldErrors == null ? List.of() : List.copyOf(fieldErrors);
    }

    public List<FieldErrorDetail> getFieldErrors() {
        return fieldErrors;
    }
}
