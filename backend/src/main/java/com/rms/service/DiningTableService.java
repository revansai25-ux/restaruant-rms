package com.rms.service;

import com.rms.dto.request.DiningTableRequest;
import com.rms.dto.response.DiningTableResponse;
import com.rms.dto.response.PageResponse;
import com.rms.entity.TableStatus;
import org.springframework.data.domain.Pageable;

public interface DiningTableService {

    PageResponse<DiningTableResponse> findAll(
        String q,
        TableStatus status,
        Integer minCapacity,
        Pageable pageable
    );

    DiningTableResponse findById(Long id);

    DiningTableResponse create(DiningTableRequest request);

    DiningTableResponse update(Long id, DiningTableRequest request);

    DiningTableResponse deactivate(Long id);

    DiningTableResponse updateStatus(Long id, TableStatus status);

    void delete(Long id);
}
