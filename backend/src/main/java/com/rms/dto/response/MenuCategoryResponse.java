package com.rms.dto.response;

public record MenuCategoryResponse(
    Long categoryId,
    String categoryName,
    String description,
    boolean active,
    long itemCount
) {
}
