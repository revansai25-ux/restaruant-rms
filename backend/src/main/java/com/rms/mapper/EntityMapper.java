package com.rms.mapper;

import com.rms.dto.response.CustomerResponse;
import com.rms.dto.response.DiningTableResponse;
import com.rms.dto.response.MenuCategoryResponse;
import com.rms.dto.response.MenuItemResponse;
import com.rms.dto.response.ReservationResponse;
import com.rms.entity.Customer;
import com.rms.entity.DiningTable;
import com.rms.entity.MenuCategory;
import com.rms.entity.MenuItem;
import com.rms.entity.Reservation;
import org.springframework.stereotype.Component;

@Component
public class EntityMapper {

    public MenuCategoryResponse toMenuCategoryResponse(MenuCategory entity, long itemCount) {
        return new MenuCategoryResponse(
            entity.getCategoryId(),
            entity.getCategoryName(),
            entity.getDescription(),
            entity.isActive(),
            itemCount
        );
    }

    public MenuItemResponse toMenuItemResponse(MenuItem entity) {
        return new MenuItemResponse(
            entity.getMenuItemId(),
            entity.getItemCode(),
            entity.getItemName(),
            entity.getCategory().getCategoryId(),
            entity.getCategory().getCategoryName(),
            entity.getCategory().isActive(),
            entity.getPrice(),
            entity.getDietaryLabel(),
            entity.getAvailabilityStatus()
        );
    }

    public DiningTableResponse toDiningTableResponse(DiningTable entity) {
        return new DiningTableResponse(
            entity.getTableId(),
            entity.getTableNumber(),
            entity.getSeatingCapacity(),
            entity.getSectionName(),
            entity.getTableStatus()
        );
    }

    public CustomerResponse toCustomerResponse(Customer entity) {
        return new CustomerResponse(
            entity.getCustomerId(),
            entity.getCustomerName(),
            entity.getPhone(),
            entity.getEmail(),
            entity.getNotes()
        );
    }

    public ReservationResponse toReservationResponse(Reservation entity) {
        return new ReservationResponse(
            entity.getReservationId(),
            entity.getReservationCode(),
            entity.getCustomer().getCustomerId(),
            entity.getCustomer().getCustomerName(),
            entity.getCustomer().getPhone(),
            entity.getDiningTable().getTableId(),
            entity.getDiningTable().getTableNumber(),
            entity.getDiningTable().getSectionName(),
            entity.getDiningTable().getSeatingCapacity(),
            entity.getReservationDate(),
            entity.getStartTime(),
            entity.getEndTime(),
            entity.getGuestCount(),
            entity.getStatus(),
            entity.getSpecialRequest()
        );
    }
}
