package com.rms.service;

import com.rms.dto.request.ReservationRequest;
import com.rms.dto.response.DiningTableResponse;
import com.rms.dto.response.PageResponse;
import com.rms.dto.response.ReservationResponse;
import com.rms.entity.ReservationStatus;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import org.springframework.data.domain.Pageable;

public interface ReservationService {

    PageResponse<ReservationResponse> findAll(
        String q,
        LocalDate date,
        ReservationStatus status,
        Long tableId,
        Long customerId,
        Pageable pageable
    );

    ReservationResponse findById(Long id);

    List<DiningTableResponse> findAvailableTables(
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        Integer guests,
        Long excludeReservationId
    );

    ReservationResponse create(ReservationRequest request);

    ReservationResponse update(Long id, ReservationRequest request);

    ReservationResponse cancel(Long id);

    ReservationResponse checkIn(Long id);

    ReservationResponse complete(Long id);

    void delete(Long id);
}
