package com.rms.service;

import com.rms.dto.request.MenuCategoryRequest;
import com.rms.dto.response.MenuCategoryResponse;
import com.rms.dto.response.PageResponse;
import org.springframework.data.domain.Pageable;

public interface MenuCategoryService {

    PageResponse<MenuCategoryResponse> findAll(String q, boolean activeOnly, Pageable pageable);

    MenuCategoryResponse findById(Long id);

    MenuCategoryResponse create(MenuCategoryRequest request);

    MenuCategoryResponse update(Long id, MenuCategoryRequest request);

    MenuCategoryResponse deactivate(Long id);

    MenuCategoryResponse activate(Long id);

    void delete(Long id);
}
