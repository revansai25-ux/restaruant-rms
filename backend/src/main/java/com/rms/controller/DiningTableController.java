package com.rms.controller;

import com.rms.dto.request.DiningTableRequest;
import com.rms.dto.response.DiningTableResponse;
import com.rms.dto.response.PageResponse;
import com.rms.entity.TableStatus;
import com.rms.service.DiningTableService;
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
@RequestMapping("/api/dining-tables")
@Tag(name = "Dining Tables", description = "CRUD and status management for restaurant dining tables")
public class DiningTableController {

    private final DiningTableService tableService;

    public DiningTableController(DiningTableService tableService) {
        this.tableService = tableService;
    }

    @GetMapping
    @Operation(summary = "List dining tables with search, filters, pagination, and sorting")
    public ResponseEntity<PageResponse<DiningTableResponse>> list(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) TableStatus status,
        @RequestParam(required = false) Integer minCapacity,
        @PageableDefault(size = 20, sort = "tableNumber", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(tableService.findAll(q, status, minCapacity, pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a dining table by ID")
    public ResponseEntity<DiningTableResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(tableService.findById(id));
    }

    @PostMapping
    @Operation(summary = "Create a new dining table")
    public ResponseEntity<DiningTableResponse> create(@Valid @RequestBody DiningTableRequest request) {
        DiningTableResponse created = tableService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}")
            .buildAndExpand(created.tableId())
            .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an existing dining table")
    public ResponseEntity<DiningTableResponse> update(
        @PathVariable Long id,
        @Valid @RequestBody DiningTableRequest request
    ) {
        return ResponseEntity.ok(tableService.update(id, request));
    }

    @PatchMapping("/{id}/deactivate")
    @Operation(summary = "Deactivate a dining table (sets status to INACTIVE)")
    public ResponseEntity<DiningTableResponse> deactivate(@PathVariable Long id) {
        return ResponseEntity.ok(tableService.deactivate(id));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update the status of a dining table")
    public ResponseEntity<DiningTableResponse> updateStatus(
        @PathVariable Long id,
        @RequestParam TableStatus status
    ) {
        return ResponseEntity.ok(tableService.updateStatus(id, status));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a dining table (blocked with 409 if reservations exist)")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        tableService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
