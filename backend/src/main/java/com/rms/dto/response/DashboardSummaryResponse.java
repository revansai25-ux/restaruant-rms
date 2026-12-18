package com.rms.dto.response;

import java.util.List;
import java.util.Map;

public record DashboardSummaryResponse(
    long todayReservationCount,
    Map<String, Long> byStatusCounts,
    TableOccupancy tableOccupancy,
    List<ReservationResponse> todayReservations,
    List<ReservationResponse> upcomingReservations,
    long totalCustomers,
    long totalMenuItems,
    long availableMenuItems,
    long totalCategories
) {
    public record TableOccupancy(
        long totalTables,
        long available,
        long reserved,
        long occupied,
        long inactive
    ) {
    }
}
