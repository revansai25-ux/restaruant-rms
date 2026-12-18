package com.rms.service.impl;

import com.rms.dto.response.DashboardSummaryResponse;
import com.rms.dto.response.DashboardSummaryResponse.TableOccupancy;
import com.rms.dto.response.ReservationResponse;
import com.rms.entity.AvailabilityStatus;
import com.rms.entity.ReservationStatus;
import com.rms.entity.TableStatus;
import com.rms.mapper.EntityMapper;
import com.rms.repository.CustomerRepository;
import com.rms.repository.DiningTableRepository;
import com.rms.repository.MenuCategoryRepository;
import com.rms.repository.MenuItemRepository;
import com.rms.repository.ReservationRepository;
import com.rms.service.DashboardService;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class DashboardServiceImpl implements DashboardService {

    private final ReservationRepository reservationRepository;
    private final DiningTableRepository tableRepository;
    private final CustomerRepository customerRepository;
    private final MenuItemRepository menuItemRepository;
    private final MenuCategoryRepository menuCategoryRepository;
    private final EntityMapper mapper;
    private final Clock clock;

    public DashboardServiceImpl(
        ReservationRepository reservationRepository,
        DiningTableRepository tableRepository,
        CustomerRepository customerRepository,
        MenuItemRepository menuItemRepository,
        MenuCategoryRepository menuCategoryRepository,
        EntityMapper mapper,
        Clock clock
    ) {
        this.reservationRepository = reservationRepository;
        this.tableRepository = tableRepository;
        this.customerRepository = customerRepository;
        this.menuItemRepository = menuItemRepository;
        this.menuCategoryRepository = menuCategoryRepository;
        this.mapper = mapper;
        this.clock = clock;
    }

    @Override
    public DashboardSummaryResponse getSummary() {
        LocalDate today = LocalDate.now(clock);
        LocalTime now = LocalTime.now(clock);

        long todayCount = reservationRepository.countByReservationDate(today);

        Map<String, Long> byStatusCounts = new LinkedHashMap<>();
        for (ReservationStatus status : ReservationStatus.values()) {
            byStatusCounts.put(status.name(), reservationRepository.countByReservationDateAndStatus(today, status));
        }

        long available = tableRepository.countByTableStatus(TableStatus.AVAILABLE);
        long reserved = tableRepository.countByTableStatus(TableStatus.RESERVED);
        long occupied = tableRepository.countByTableStatus(TableStatus.OCCUPIED);
        long inactive = tableRepository.countByTableStatus(TableStatus.INACTIVE);
        TableOccupancy occupancy = new TableOccupancy(
            available + reserved + occupied + inactive,
            available,
            reserved,
            occupied,
            inactive
        );

        List<ReservationResponse> todayReservations = reservationRepository
            .findByReservationDateOrderByStartTimeAsc(today)
            .stream()
            .map(mapper::toReservationResponse)
            .toList();

        List<ReservationResponse> upcomingReservations = reservationRepository
            .findUpcomingReservations(today, now, PageRequest.of(0, 10))
            .stream()
            .map(mapper::toReservationResponse)
            .toList();

        return new DashboardSummaryResponse(
            todayCount,
            byStatusCounts,
            occupancy,
            todayReservations,
            upcomingReservations,
            customerRepository.count(),
            menuItemRepository.count(),
            menuItemRepository.countByAvailabilityStatusAndCategoryActiveTrue(AvailabilityStatus.AVAILABLE),
            menuCategoryRepository.count()
        );
    }
}
