package com.rms.controller;

import com.rms.dto.request.MenuItemRequest;
import com.rms.dto.response.MenuItemResponse;
import com.rms.dto.response.PageResponse;
import com.rms.entity.AvailabilityStatus;
import com.rms.entity.DietaryLabel;
import com.rms.service.MenuItemService;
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
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/menu-items")
@Tag(name = "Menu Items", description = "CRUD and filtered search for restaurant menu items")
public class MenuItemController {

    private final MenuItemService menuItemService;

    public MenuItemController(MenuItemService menuItemService) {
        this.menuItemService = menuItemService;
    }

    @GetMapping
    @Operation(summary = "List menu items with search, filters, pagination, and sorting")
    public ResponseEntity<PageResponse<MenuItemResponse>> list(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) Long categoryId,
        @RequestParam(required = false) DietaryLabel dietaryLabel,
        @RequestParam(required = false) AvailabilityStatus availabilityStatus,
        @RequestParam(defaultValue = "false") boolean includeInactiveCategories,
        @PageableDefault(size = 20, sort = "itemName", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(
            menuItemService.findAll(
                q,
                categoryId,
                dietaryLabel,
                availabilityStatus,
                includeInactiveCategories,
                pageable
            )
        );
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a menu item by ID")
    public ResponseEntity<MenuItemResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(menuItemService.findById(id));
    }

    @PostMapping
    @Operation(summary = "Create a new menu item")
    public ResponseEntity<MenuItemResponse> create(@Valid @RequestBody MenuItemRequest request) {
        MenuItemResponse created = menuItemService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}")
            .buildAndExpand(created.menuItemId())
            .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an existing menu item")
    public ResponseEntity<MenuItemResponse> update(
        @PathVariable Long id,
        @Valid @RequestBody MenuItemRequest request
    ) {
        return ResponseEntity.ok(menuItemService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a menu item")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        menuItemService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
