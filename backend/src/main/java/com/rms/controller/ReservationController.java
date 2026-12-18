package com.rms.controller;

import com.rms.dto.request.ReservationRequest;
import com.rms.dto.response.DiningTableResponse;
import com.rms.dto.response.PageResponse;
import com.rms.dto.response.ReservationResponse;
import com.rms.entity.ReservationStatus;
import com.rms.service.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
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
@RequestMapping("/api/reservations")
@Tag(name = "Reservations", description = "Table reservations, availability checks, and status transitions")
public class ReservationController {

    private final ReservationService reservationService;

    public ReservationController(ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    @GetMapping
    @Operation(summary = "List reservations with search, date/status filters, pagination, and sorting")
    public ResponseEntity<PageResponse<ReservationResponse>> list(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
        @RequestParam(required = false) ReservationStatus status,
        @RequestParam(required = false) Long tableId,
        @RequestParam(required = false) Long customerId,
        @PageableDefault(size = 20, sort = {"reservationDate", "startTime"}, direction = Sort.Direction.DESC)
        Pageable pageable
    ) {
        return ResponseEntity.ok(
            reservationService.findAll(q, date, status, tableId, customerId, pageable)
        );
    }

    @GetMapping("/availability")
    @Operation(summary = "Find dining tables available for a date/time interval and guest count")
    public ResponseEntity<List<DiningTableResponse>> checkAvailability(
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime startTime,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime endTime,
        @RequestParam Integer guests,
        @RequestParam(required = false) Long excludeReservationId
    ) {
        return ResponseEntity.ok(
            reservationService.findAvailableTables(date, startTime, endTime, guests, excludeReservationId)
        );
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a reservation by ID")
    public ResponseEntity<ReservationResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(reservationService.findById(id));
    }

    @PostMapping
    @Operation(summary = "Create a new reservation (enforces overlap, capacity, and table status rules)")
    public ResponseEntity<ReservationResponse> create(@Valid @RequestBody ReservationRequest request) {
        ReservationResponse created = reservationService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}")
            .buildAndExpand(created.reservationId())
            .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an existing reservation (overlap check excludes this reservation)")
    public ResponseEntity<ReservationResponse> update(
        @PathVariable Long id,
        @Valid @RequestBody ReservationRequest request
    ) {
        return ResponseEntity.ok(reservationService.update(id, request));
    }

    @PatchMapping("/{id}/cancel")
    @Operation(summary = "Cancel a reservation and free the time slot")
    public ResponseEntity<ReservationResponse> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(reservationService.cancel(id));
    }

    @PatchMapping("/{id}/check-in")
    @Operation(summary = "Check in a BOOKED reservation on its reservation date")
    public ResponseEntity<ReservationResponse> checkIn(@PathVariable Long id) {
        return ResponseEntity.ok(reservationService.checkIn(id));
    }

    @PatchMapping("/{id}/complete")
    @Operation(summary = "Mark a CHECKED_IN reservation as COMPLETED and free the table")
    public ResponseEntity<ReservationResponse> complete(@PathVariable Long id) {
        return ResponseEntity.ok(reservationService.complete(id));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a reservation record")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        reservationService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
