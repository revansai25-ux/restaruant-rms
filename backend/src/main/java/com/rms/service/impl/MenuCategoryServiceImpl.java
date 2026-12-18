package com.rms.service.impl;

import com.rms.dto.request.MenuCategoryRequest;
import com.rms.dto.response.MenuCategoryResponse;
import com.rms.dto.response.PageResponse;
import com.rms.entity.MenuCategory;
import com.rms.exception.ConflictException;
import com.rms.exception.ResourceNotFoundException;
import com.rms.mapper.EntityMapper;
import com.rms.repository.MenuCategoryRepository;
import com.rms.repository.MenuItemRepository;
import com.rms.service.MenuCategoryService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class MenuCategoryServiceImpl implements MenuCategoryService {

    private final MenuCategoryRepository categoryRepository;
    private final MenuItemRepository menuItemRepository;
    private final EntityMapper mapper;

    public MenuCategoryServiceImpl(
        MenuCategoryRepository categoryRepository,
        MenuItemRepository menuItemRepository,
        EntityMapper mapper
    ) {
        this.categoryRepository = categoryRepository;
        this.menuItemRepository = menuItemRepository;
        this.mapper = mapper;
    }

    @Override
    public PageResponse<MenuCategoryResponse> findAll(String q, boolean activeOnly, Pageable pageable) {
        String query = q == null ? null : q.trim();
        Page<MenuCategoryResponse> page = categoryRepository.search(query, activeOnly, pageable)
            .map(category -> mapper.toMenuCategoryResponse(
                category,
                menuItemRepository.countByCategoryCategoryId(category.getCategoryId())
            ));
        return PageResponse.from(page);
    }

    @Override
    public MenuCategoryResponse findById(Long id) {
        MenuCategory category = getCategoryOrThrow(id);
        return mapper.toMenuCategoryResponse(
            category,
            menuItemRepository.countByCategoryCategoryId(category.getCategoryId())
        );
    }

    @Override
    @Transactional
    public MenuCategoryResponse create(MenuCategoryRequest request) {
        String normalizedName = request.categoryName().trim();
        if (categoryRepository.existsByCategoryNameIgnoreCase(normalizedName)) {
            throw new ConflictException(
                "Menu category '" + normalizedName + "' already exists",
                "categoryName",
                "Category name must be unique"
            );
        }

        MenuCategory category = new MenuCategory();
        category.setCategoryName(normalizedName);
        category.setDescription(trimToNull(request.description()));
        category.setActive(request.active() == null || request.active());

        MenuCategory saved = categoryRepository.save(category);
        return mapper.toMenuCategoryResponse(saved, 0L);
    }

    @Override
    @Transactional
    public MenuCategoryResponse update(Long id, MenuCategoryRequest request) {
        MenuCategory category = getCategoryOrThrow(id);
        String normalizedName = request.categoryName().trim();
        if (categoryRepository.existsByCategoryNameIgnoreCaseAndCategoryIdNot(normalizedName, id)) {
            throw new ConflictException(
                "Menu category '" + normalizedName + "' already exists",
                "categoryName",
                "Category name must be unique"
            );
        }

        category.setCategoryName(normalizedName);
        category.setDescription(trimToNull(request.description()));
        if (request.active() != null) {
            category.setActive(request.active());
        }

        MenuCategory saved = categoryRepository.save(category);
        return mapper.toMenuCategoryResponse(
            saved,
            menuItemRepository.countByCategoryCategoryId(saved.getCategoryId())
        );
    }

    @Override
    @Transactional
    public MenuCategoryResponse deactivate(Long id) {
        MenuCategory category = getCategoryOrThrow(id);
        category.setActive(false);
        MenuCategory saved = categoryRepository.save(category);
        return mapper.toMenuCategoryResponse(
            saved,
            menuItemRepository.countByCategoryCategoryId(saved.getCategoryId())
        );
    }

    @Override
    @Transactional
    public MenuCategoryResponse activate(Long id) {
        MenuCategory category = getCategoryOrThrow(id);
        category.setActive(true);
        MenuCategory saved = categoryRepository.save(category);
        return mapper.toMenuCategoryResponse(
            saved,
            menuItemRepository.countByCategoryCategoryId(saved.getCategoryId())
        );
    }

    @Override
    @Transactional
    public void delete(Long id) {
        MenuCategory category = getCategoryOrThrow(id);
        if (menuItemRepository.existsByCategoryCategoryId(id)) {
            throw new ConflictException(
                "Cannot delete category '" + category.getCategoryName()
                    + "' because it still contains menu items. Deactivate the category instead."
            );
        }
        categoryRepository.delete(category);
    }

    private MenuCategory getCategoryOrThrow(Long id) {
        return categoryRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Menu category not found with id: " + id));
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
