package com.rms.controller;

import com.rms.dto.request.MenuCategoryRequest;
import com.rms.dto.response.MenuCategoryResponse;
import com.rms.dto.response.PageResponse;
import com.rms.service.MenuCategoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/menu-categories")
@Tag(name = "Menu Categories", description = "CRUD and activation management for menu categories")
public class MenuCategoryController {

    private final MenuCategoryService categoryService;

    public MenuCategoryController(MenuCategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    @Operation(summary = "List menu categories with search, pagination, and sorting")
    public ResponseEntity<PageResponse<MenuCategoryResponse>> list(
        @RequestParam(required = false) String q,
        @RequestParam(defaultValue = "false") boolean activeOnly,
        @PageableDefault(size = 20, sort = "categoryName", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(categoryService.findAll(q, activeOnly, pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a menu category by ID")
    public ResponseEntity<MenuCategoryResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(categoryService.findById(id));
    }

    @PostMapping
    @Operation(summary = "Create a new menu category")
    public ResponseEntity<MenuCategoryResponse> create(@Valid @RequestBody MenuCategoryRequest request) {
        MenuCategoryResponse created = categoryService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}")
            .buildAndExpand(created.categoryId())
            .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an existing menu category")
    public ResponseEntity<MenuCategoryResponse> update(
        @PathVariable Long id,
        @Valid @RequestBody MenuCategoryRequest request
    ) {
        return ResponseEntity.ok(categoryService.update(id, request));
    }

    @PatchMapping("/{id}/deactivate")
    @Operation(summary = "Deactivate a menu category (hides its items from selection)")
    public ResponseEntity<MenuCategoryResponse> deactivate(@PathVariable Long id) {
        return ResponseEntity.ok(categoryService.deactivate(id));
    }

    @PatchMapping("/{id}/activate")
    @Operation(summary = "Reactivate a menu category")
    public ResponseEntity<MenuCategoryResponse> activate(@PathVariable Long id) {
        return ResponseEntity.ok(categoryService.activate(id));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a menu category (blocked with 409 if items exist)")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        categoryService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
