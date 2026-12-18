package com.rms.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.rms.dto.request.CustomerRequest;
import com.rms.dto.request.DiningTableRequest;
import com.rms.dto.request.MenuCategoryRequest;
import com.rms.dto.request.MenuItemRequest;
import com.rms.dto.response.DiningTableResponse;
import com.rms.entity.AvailabilityStatus;
import com.rms.entity.Customer;
import com.rms.entity.DietaryLabel;
import com.rms.entity.DiningTable;
import com.rms.entity.MenuCategory;
import com.rms.entity.TableStatus;
import com.rms.exception.BusinessRuleException;
import com.rms.exception.ConflictException;
import com.rms.mapper.EntityMapper;
import com.rms.repository.CustomerRepository;
import com.rms.repository.DiningTableRepository;
import com.rms.repository.MenuCategoryRepository;
import com.rms.repository.MenuItemRepository;
import com.rms.repository.ReservationRepository;
import com.rms.service.impl.CustomerServiceImpl;
import com.rms.service.impl.DiningTableServiceImpl;
import com.rms.service.impl.MenuCategoryServiceImpl;
import com.rms.service.impl.MenuItemServiceImpl;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class CatalogAndResourceServiceTest {

    private static final Clock FIXED_CLOCK = Clock.fixed(
        Instant.parse("2026-12-18T10:00:00Z"),
        ZoneId.of("UTC")
    );

    @Mock
    private MenuCategoryRepository categoryRepository;
    @Mock
    private MenuItemRepository menuItemRepository;
    @Mock
    private DiningTableRepository tableRepository;
    @Mock
    private CustomerRepository customerRepository;
    @Mock
    private ReservationRepository reservationRepository;

    private MenuCategoryServiceImpl categoryService;
    private MenuItemServiceImpl menuItemService;
    private DiningTableServiceImpl tableService;
    private CustomerServiceImpl customerService;

    @BeforeEach
    void setUp() {
        EntityMapper mapper = new EntityMapper();
        categoryService = new MenuCategoryServiceImpl(categoryRepository, menuItemRepository, mapper);
        menuItemService = new MenuItemServiceImpl(menuItemRepository, categoryRepository, mapper);
        tableService = new DiningTableServiceImpl(tableRepository, reservationRepository, mapper, FIXED_CLOCK);
        customerService = new CustomerServiceImpl(customerRepository, reservationRepository, mapper, FIXED_CLOCK);
    }

    @Test
    @DisplayName("Rule 5: Deleting a table with future non-cancelled reservations fails with 409; deactivate succeeds")
    void deleteTableWithFutureReservationsBlockedDeactivateAllowed() {
        DiningTable table = new DiningTable(1L, "T01", 4, "Main Hall", TableStatus.RESERVED);
        when(tableRepository.findById(1L)).thenReturn(Optional.of(table));
        when(reservationRepository.existsFutureNonCancelledByTable(
            1L, LocalDate.of(2026, 12, 18), LocalTime.of(10, 0)
        )).thenReturn(true);

        assertThatThrownBy(() -> tableService.delete(1L))
            .isInstanceOf(ConflictException.class)
            .hasMessageContaining("future non-cancelled reservations");

        when(tableRepository.save(any(DiningTable.class))).thenAnswer(inv -> inv.getArgument(0));
        DiningTableResponse deactivated = tableService.deactivate(1L);
        assertThat(deactivated.tableStatus()).isEqualTo(TableStatus.INACTIVE);
    }

    @Test
    @DisplayName("Rule 5: Deleting a customer with future non-cancelled reservations fails with 409")
    void deleteCustomerWithFutureReservationsBlocked() {
        Customer customer = new Customer(1L, "Maya Lin", "9876543211", "maya@example.com", null);
        when(customerRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(reservationRepository.existsFutureNonCancelledByCustomer(
            1L, LocalDate.of(2026, 12, 18), LocalTime.of(10, 0)
        )).thenReturn(true);

        assertThatThrownBy(() -> customerService.delete(1L))
            .isInstanceOf(ConflictException.class)
            .hasMessageContaining("future non-cancelled reservations");
    }

    @Test
    @DisplayName("Rule 6: Deleting a menu category with items is blocked (409); adding item to inactive category blocked (422)")
    void categoryDeletionAndInactiveCategoryRules() {
        MenuCategory category = new MenuCategory(1L, "Starters", "Appetizers", true);
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(menuItemRepository.existsByCategoryCategoryId(1L)).thenReturn(true);

        assertThatThrownBy(() -> categoryService.delete(1L))
            .isInstanceOf(ConflictException.class)
            .hasMessageContaining("still contains menu items");

        MenuCategory inactiveCat = new MenuCategory(2L, "Seasonal", "Off-season", false);
        when(menuItemRepository.existsByItemCodeIgnoreCase("SEA-001")).thenReturn(false);
        when(categoryRepository.findById(2L)).thenReturn(Optional.of(inactiveCat));

        MenuItemRequest itemReq = new MenuItemRequest(
            "SEA-001", "Pumpkin Tart", 2L, new BigDecimal("12.50"),
            DietaryLabel.VEG, AvailabilityStatus.AVAILABLE
        );
        assertThatThrownBy(() -> menuItemService.create(itemReq))
            .isInstanceOf(BusinessRuleException.class)
            .hasMessageContaining("inactive category");
    }

    @Test
    @DisplayName("Rule 9: Unique constraints enforced for categoryName, itemCode, tableNumber, phone, and email")
    void uniqueConstraintsThrowConflict() {
        when(categoryRepository.existsByCategoryNameIgnoreCase("Desserts")).thenReturn(true);
        assertThatThrownBy(() -> categoryService.create(new MenuCategoryRequest("Desserts", null, true)))
            .isInstanceOf(ConflictException.class);

        when(menuItemRepository.existsByItemCodeIgnoreCase("STR-001")).thenReturn(true);
        assertThatThrownBy(() -> menuItemService.create(
            new MenuItemRequest("STR-001", "Soup", 1L, new BigDecimal("8.00"), DietaryLabel.VEG, AvailabilityStatus.AVAILABLE)
        )).isInstanceOf(ConflictException.class);

        when(tableRepository.existsByTableNumberIgnoreCase("T01")).thenReturn(true);
        assertThatThrownBy(() -> tableService.create(
            new DiningTableRequest("T01", 4, "Window", TableStatus.AVAILABLE)
        )).isInstanceOf(ConflictException.class);

        when(customerRepository.existsByPhone("9876543210")).thenReturn(true);
        assertThatThrownBy(() -> customerService.create(
            new CustomerRequest("Duplicate Phone", "9876543210", "dup@example.com", null)
        )).isInstanceOf(ConflictException.class);

        when(customerRepository.existsByPhone("9999999999")).thenReturn(false);
        when(customerRepository.existsByEmailIgnoreCase("maya@example.com")).thenReturn(true);
        assertThatThrownBy(() -> customerService.create(
            new CustomerRequest("Duplicate Email", "9999999999", "maya@example.com", null)
        )).isInstanceOf(ConflictException.class);
    }
}
