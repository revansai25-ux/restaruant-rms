package com.rms.service.impl;

import com.rms.dto.request.CustomerRequest;
import com.rms.dto.response.CustomerResponse;
import com.rms.dto.response.PageResponse;
import com.rms.dto.response.ReservationResponse;
import com.rms.entity.Customer;
import com.rms.exception.ConflictException;
import com.rms.exception.ResourceNotFoundException;
import com.rms.mapper.EntityMapper;
import com.rms.repository.CustomerRepository;
import com.rms.repository.ReservationRepository;
import com.rms.service.CustomerService;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CustomerServiceImpl implements CustomerService {

    private final CustomerRepository customerRepository;
    private final ReservationRepository reservationRepository;
    private final EntityMapper mapper;
    private final Clock clock;

    public CustomerServiceImpl(
        CustomerRepository customerRepository,
        ReservationRepository reservationRepository,
        EntityMapper mapper,
        Clock clock
    ) {
        this.customerRepository = customerRepository;
        this.reservationRepository = reservationRepository;
        this.mapper = mapper;
        this.clock = clock;
    }

    @Override
    public PageResponse<CustomerResponse> findAll(String q, Pageable pageable) {
        String query = q == null ? null : q.trim();
        Page<CustomerResponse> page = customerRepository.search(query, pageable)
            .map(mapper::toCustomerResponse);
        return PageResponse.from(page);
    }

    @Override
    public CustomerResponse findById(Long id) {
        return mapper.toCustomerResponse(getCustomerOrThrow(id));
    }

    @Override
    public List<ReservationResponse> findReservationHistory(Long customerId) {
        getCustomerOrThrow(customerId);
        return reservationRepository
            .findByCustomerCustomerIdOrderByReservationDateDescStartTimeDesc(customerId)
            .stream()
            .map(mapper::toReservationResponse)
            .toList();
    }

    @Override
    @Transactional
    public CustomerResponse create(CustomerRequest request) {
        String phone = request.phone().trim();
        String email = normalizeEmail(request.email());

        if (customerRepository.existsByPhone(phone)) {
            throw new ConflictException(
                "Customer with phone '" + phone + "' already exists",
                "phone",
                "Phone number is already registered"
            );
        }
        if (email != null && customerRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException(
                "Customer with email '" + email + "' already exists",
                "email",
                "Email address is already registered"
            );
        }

        Customer customer = new Customer();
        customer.setCustomerName(request.customerName().trim());
        customer.setPhone(phone);
        customer.setEmail(email);
        customer.setNotes(trimToNull(request.notes()));

        return mapper.toCustomerResponse(customerRepository.save(customer));
    }

    @Override
    @Transactional
    public CustomerResponse update(Long id, CustomerRequest request) {
        Customer customer = getCustomerOrThrow(id);
        String phone = request.phone().trim();
        String email = normalizeEmail(request.email());

        if (customerRepository.existsByPhoneAndCustomerIdNot(phone, id)) {
            throw new ConflictException(
                "Customer with phone '" + phone + "' already exists",
                "phone",
                "Phone number is already registered"
            );
        }
        if (email != null && customerRepository.existsByEmailIgnoreCaseAndCustomerIdNot(email, id)) {
            throw new ConflictException(
                "Customer with email '" + email + "' already exists",
                "email",
                "Email address is already registered"
            );
        }

        customer.setCustomerName(request.customerName().trim());
        customer.setPhone(phone);
        customer.setEmail(email);
        customer.setNotes(trimToNull(request.notes()));

        return mapper.toCustomerResponse(customerRepository.save(customer));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Customer customer = getCustomerOrThrow(id);
        LocalDate today = LocalDate.now(clock);
        LocalTime now = LocalTime.now(clock);

        if (reservationRepository.existsFutureNonCancelledByCustomer(id, today, now)) {
            throw new ConflictException(
                "Cannot delete customer '" + customer.getCustomerName()
                    + "' because they have future non-cancelled reservations."
            );
        }
        if (reservationRepository.existsByCustomerCustomerId(id)) {
            throw new ConflictException(
                "Cannot delete customer '" + customer.getCustomerName()
                    + "' because they have existing reservation history."
            );
        }
        customerRepository.delete(customer);
    }

    private Customer getCustomerOrThrow(Long id) {
        return customerRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Customer not found with id: " + id));
    }

    private String normalizeEmail(String email) {
        String trimmed = trimToNull(email);
        return trimmed == null ? null : trimmed.toLowerCase();
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
