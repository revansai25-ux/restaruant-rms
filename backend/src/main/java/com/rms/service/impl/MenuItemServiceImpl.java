package com.rms.service.impl;

import com.rms.dto.request.MenuItemRequest;
import com.rms.dto.response.MenuItemResponse;
import com.rms.dto.response.PageResponse;
import com.rms.entity.AvailabilityStatus;
import com.rms.entity.DietaryLabel;
import com.rms.entity.MenuCategory;
import com.rms.entity.MenuItem;
import com.rms.exception.BusinessRuleException;
import com.rms.exception.ConflictException;
import com.rms.exception.ResourceNotFoundException;
import com.rms.mapper.EntityMapper;
import com.rms.repository.MenuCategoryRepository;
import com.rms.repository.MenuItemRepository;
import com.rms.service.MenuItemService;
import java.math.BigDecimal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class MenuItemServiceImpl implements MenuItemService {

    private final MenuItemRepository menuItemRepository;
    private final MenuCategoryRepository categoryRepository;
    private final EntityMapper mapper;

    public MenuItemServiceImpl(
        MenuItemRepository menuItemRepository,
        MenuCategoryRepository categoryRepository,
        EntityMapper mapper
    ) {
        this.menuItemRepository = menuItemRepository;
        this.categoryRepository = categoryRepository;
        this.mapper = mapper;
    }

    @Override
    public PageResponse<MenuItemResponse> findAll(
        String q,
        Long categoryId,
        DietaryLabel dietaryLabel,
        AvailabilityStatus availabilityStatus,
        boolean includeInactiveCategories,
        Pageable pageable
    ) {
        String query = q == null ? null : q.trim();
        Page<MenuItemResponse> page = menuItemRepository.search(
            query,
            categoryId,
            dietaryLabel,
            availabilityStatus,
            includeInactiveCategories,
            pageable
        ).map(mapper::toMenuItemResponse);
        return PageResponse.from(page);
    }

    @Override
    public MenuItemResponse findById(Long id) {
        return mapper.toMenuItemResponse(getMenuItemOrThrow(id));
    }

    @Override
    @Transactional
    public MenuItemResponse create(MenuItemRequest request) {
        String normalizedCode = request.itemCode().trim().toUpperCase();
        if (menuItemRepository.existsByItemCodeIgnoreCase(normalizedCode)) {
            throw new ConflictException(
                "Menu item with code '" + normalizedCode + "' already exists",
                "itemCode",
                "Item code must be unique"
            );
        }

        validatePrice(request.price());
        MenuCategory category = getCategoryOrThrow(request.categoryId());
        if (!category.isActive()) {
            throw new BusinessRuleException(
                "Cannot assign menu item to an inactive category '" + category.getCategoryName() + "'",
                "categoryId",
                "Selected category is inactive"
            );
        }

        MenuItem item = new MenuItem();
        item.setItemCode(normalizedCode);
        item.setItemName(request.itemName().trim());
        item.setCategory(category);
        item.setPrice(request.price());
        item.setDietaryLabel(request.dietaryLabel());
        item.setAvailabilityStatus(request.availabilityStatus());

        return mapper.toMenuItemResponse(menuItemRepository.save(item));
    }

    @Override
    @Transactional
    public MenuItemResponse update(Long id, MenuItemRequest request) {
        MenuItem item = getMenuItemOrThrow(id);
        String normalizedCode = request.itemCode().trim().toUpperCase();
        if (menuItemRepository.existsByItemCodeIgnoreCaseAndMenuItemIdNot(normalizedCode, id)) {
            throw new ConflictException(
                "Menu item with code '" + normalizedCode + "' already exists",
                "itemCode",
                "Item code must be unique"
            );
        }

        validatePrice(request.price());
        MenuCategory category = getCategoryOrThrow(request.categoryId());
        if (!category.isActive() && request.availabilityStatus() == AvailabilityStatus.AVAILABLE) {
            throw new BusinessRuleException(
                "Cannot mark item AVAILABLE while its category '" + category.getCategoryName() + "' is inactive",
                "availabilityStatus",
                "Activate the category first or set status to UNAVAILABLE"
            );
        }

        item.setItemCode(normalizedCode);
        item.setItemName(request.itemName().trim());
        item.setCategory(category);
        item.setPrice(request.price());
        item.setDietaryLabel(request.dietaryLabel());
        item.setAvailabilityStatus(request.availabilityStatus());

        return mapper.toMenuItemResponse(menuItemRepository.save(item));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        MenuItem item = getMenuItemOrThrow(id);
        menuItemRepository.delete(item);
    }

    private void validatePrice(BigDecimal price) {
        if (price == null || price.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException(
                "Price must be greater than zero",
                "price",
                "Price must be greater than 0"
            );
        }
    }

    private MenuItem getMenuItemOrThrow(Long id) {
        return menuItemRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Menu item not found with id: " + id));
    }

    private MenuCategory getCategoryOrThrow(Long categoryId) {
        return categoryRepository.findById(categoryId)
            .orElseThrow(() -> new ResourceNotFoundException("Menu category not found with id: " + categoryId));
    }
}
