package com.rms.repository;

import com.rms.entity.Customer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    boolean existsByPhone(String phone);

    boolean existsByPhoneAndCustomerIdNot(String phone, Long customerId);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndCustomerIdNot(String email, Long customerId);

    @Query("""
        SELECT c FROM Customer c
        WHERE (:q IS NULL OR :q = ''
               OR LOWER(c.customerName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(c.phone) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(c.email, '')) LIKE LOWER(CONCAT('%', :q, '%')))
        """)
    Page<Customer> search(@Param("q") String q, Pageable pageable);
}
