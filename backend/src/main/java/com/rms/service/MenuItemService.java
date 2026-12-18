package com.rms.service;

import com.rms.dto.request.MenuItemRequest;
import com.rms.dto.response.MenuItemResponse;
import com.rms.dto.response.PageResponse;
import com.rms.entity.AvailabilityStatus;
import com.rms.entity.DietaryLabel;
import org.springframework.data.domain.Pageable;

public interface MenuItemService {

    PageResponse<MenuItemResponse> findAll(
        String q,
        Long categoryId,
        DietaryLabel dietaryLabel,
        AvailabilityStatus availabilityStatus,
        boolean includeInactiveCategories,
        Pageable pageable
    );

    MenuItemResponse findById(Long id);

    MenuItemResponse create(MenuItemRequest request);

    MenuItemResponse update(Long id, MenuItemRequest request);

    void delete(Long id);
}
