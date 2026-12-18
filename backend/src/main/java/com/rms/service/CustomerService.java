package com.rms.service;

import com.rms.dto.request.CustomerRequest;
import com.rms.dto.response.CustomerResponse;
import com.rms.dto.response.PageResponse;
import com.rms.dto.response.ReservationResponse;
import java.util.List;
import org.springframework.data.domain.Pageable;

public interface CustomerService {

    PageResponse<CustomerResponse> findAll(String q, Pageable pageable);

    CustomerResponse findById(Long id);

    List<ReservationResponse> findReservationHistory(Long customerId);

    CustomerResponse create(CustomerRequest request);

    CustomerResponse update(Long id, CustomerRequest request);

    void delete(Long id);
}
