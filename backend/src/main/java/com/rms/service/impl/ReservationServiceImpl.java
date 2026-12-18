package com.rms.service.impl;

import com.rms.dto.request.ReservationRequest;
import com.rms.dto.response.DiningTableResponse;
import com.rms.dto.response.PageResponse;
import com.rms.dto.response.ReservationResponse;
import com.rms.entity.Customer;
import com.rms.entity.DiningTable;
import com.rms.entity.Reservation;
import com.rms.entity.ReservationStatus;
import com.rms.entity.TableStatus;
import com.rms.exception.BusinessRuleException;
import com.rms.exception.ConflictException;
import com.rms.exception.ResourceNotFoundException;
import com.rms.mapper.EntityMapper;
import com.rms.repository.CustomerRepository;
import com.rms.repository.DiningTableRepository;
import com.rms.repository.ReservationRepository;
import com.rms.service.ReservationService;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ReservationServiceImpl implements ReservationService {

    private static final DateTimeFormatter CODE_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final ReservationRepository reservationRepository;
    private final CustomerRepository customerRepository;
    private final DiningTableRepository tableRepository;
    private final EntityMapper mapper;
    private final Clock clock;

    public ReservationServiceImpl(
        ReservationRepository reservationRepository,
        CustomerRepository customerRepository,
        DiningTableRepository tableRepository,
        EntityMapper mapper,
        Clock clock
    ) {
        this.reservationRepository = reservationRepository;
        this.customerRepository = customerRepository;
        this.tableRepository = tableRepository;
        this.mapper = mapper;
        this.clock = clock;
    }

    @Override
    public PageResponse<ReservationResponse> findAll(
        String q,
        LocalDate date,
        ReservationStatus status,
        Long tableId,
        Long customerId,
        Pageable pageable
    ) {
        String query = q == null ? null : q.trim();
        Page<ReservationResponse> page = reservationRepository.search(
            query,
            date,
            status,
            tableId,
            customerId,
            pageable
        ).map(mapper::toReservationResponse);
        return PageResponse.from(page);
    }

    @Override
    public ReservationResponse findById(Long id) {
        return mapper.toReservationResponse(getReservationOrThrow(id));
    }

    @Override
    public List<DiningTableResponse> findAvailableTables(
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        Integer guests,
        Long excludeReservationId
    ) {
        validateTimeWindow(date, startTime, endTime);
        if (guests == null || guests < 1 || guests > 20) {
            throw new BusinessRuleException(
                "Guest count must be between 1 and 20",
                "guests",
                "Guest count must be between 1 and 20"
            );
        }

        return tableRepository
            .findAvailableTables(date, startTime, endTime, guests, excludeReservationId)
            .stream()
            .map(mapper::toDiningTableResponse)
            .toList();
    }

    @Override
    @Transactional
    public ReservationResponse create(ReservationRequest request) {
        validateTimeWindow(request.reservationDate(), request.startTime(), request.endTime());

        Customer customer = customerRepository.findById(request.customerId())
            .orElseThrow(() -> new ResourceNotFoundException(
                "Customer not found with id: " + request.customerId()
            ));

        DiningTable table = tableRepository.findById(request.tableId())
            .orElseThrow(() -> new ResourceNotFoundException(
                "Dining table not found with id: " + request.tableId()
            ));

        validateTableEligibility(table, request.guestCount());
        ensureNoOverlap(
            table.getTableId(),
            table.getTableNumber(),
            request.reservationDate(),
            request.startTime(),
            request.endTime(),
            null
        );

        Reservation reservation = new Reservation();
        reservation.setReservationCode(generateReservationCode(request.reservationDate()));
        reservation.setCustomer(customer);
        reservation.setDiningTable(table);
        reservation.setReservationDate(request.reservationDate());
        reservation.setStartTime(request.startTime());
        reservation.setEndTime(request.endTime());
        reservation.setGuestCount(request.guestCount());
        reservation.setStatus(ReservationStatus.BOOKED);
        reservation.setSpecialRequest(trimToNull(request.specialRequest()));

        Reservation saved = reservationRepository.save(reservation);

        if (request.reservationDate().equals(LocalDate.now(clock))
            && table.getTableStatus() == TableStatus.AVAILABLE) {
            table.setTableStatus(TableStatus.RESERVED);
            tableRepository.save(table);
        }

        return mapper.toReservationResponse(saved);
    }

    @Override
    @Transactional
    public ReservationResponse update(Long id, ReservationRequest request) {
        Reservation reservation = getReservationOrThrow(id);
        ReservationStatus targetStatus = request.status() != null
            ? request.status()
            : reservation.getStatus();

        if (targetStatus != ReservationStatus.CANCELLED) {
            validateTimeWindow(request.reservationDate(), request.startTime(), request.endTime());
        } else if (!request.endTime().isAfter(request.startTime())) {
            throw new BusinessRuleException(
                "End time must be after start time",
                "endTime",
                "End time must be after start time"
            );
        }

        Customer customer = customerRepository.findById(request.customerId())
            .orElseThrow(() -> new ResourceNotFoundException(
                "Customer not found with id: " + request.customerId()
            ));

        DiningTable table = tableRepository.findById(request.tableId())
            .orElseThrow(() -> new ResourceNotFoundException(
                "Dining table not found with id: " + request.tableId()
            ));

        if (targetStatus != ReservationStatus.CANCELLED) {
            validateTableEligibility(table, request.guestCount());
            ensureNoOverlap(
                table.getTableId(),
                table.getTableNumber(),
                request.reservationDate(),
                request.startTime(),
                request.endTime(),
                id
            );
        }

        reservation.setCustomer(customer);
        reservation.setDiningTable(table);
        reservation.setReservationDate(request.reservationDate());
        reservation.setStartTime(request.startTime());
        reservation.setEndTime(request.endTime());
        reservation.setGuestCount(request.guestCount());
        reservation.setStatus(targetStatus);
        reservation.setSpecialRequest(trimToNull(request.specialRequest()));

        return mapper.toReservationResponse(reservationRepository.save(reservation));
    }

    @Override
    @Transactional
    public ReservationResponse cancel(Long id) {
        Reservation reservation = getReservationOrThrow(id);
        if (reservation.getStatus() == ReservationStatus.CANCELLED) {
            throw new BusinessRuleException("Reservation is already cancelled");
        }
        if (reservation.getStatus() == ReservationStatus.COMPLETED) {
            throw new BusinessRuleException("Completed reservations cannot be cancelled");
        }

        reservation.setStatus(ReservationStatus.CANCELLED);
        Reservation saved = reservationRepository.save(reservation);

        DiningTable table = reservation.getDiningTable();
        if (table.getTableStatus() != TableStatus.INACTIVE) {
            boolean stillCheckedIn = reservationRepository.existsByDiningTableTableIdAndStatusAndReservationIdNot(
                table.getTableId(),
                ReservationStatus.CHECKED_IN,
                id
            );
            if (!stillCheckedIn) {
                table.setTableStatus(TableStatus.AVAILABLE);
                tableRepository.save(table);
            }
        }

        return mapper.toReservationResponse(saved);
    }

    @Override
    @Transactional
    public ReservationResponse checkIn(Long id) {
        Reservation reservation = getReservationOrThrow(id);
        if (reservation.getStatus() != ReservationStatus.BOOKED) {
            throw new BusinessRuleException(
                "Only BOOKED reservations can be checked in (current status: " + reservation.getStatus() + ")"
            );
        }

        LocalDate today = LocalDate.now(clock);
        if (!reservation.getReservationDate().equals(today)) {
            throw new BusinessRuleException(
                "Check-in is only allowed on the reservation date ("
                    + reservation.getReservationDate() + "). Today is " + today + "."
            );
        }

        reservation.setStatus(ReservationStatus.CHECKED_IN);
        DiningTable table = reservation.getDiningTable();
        if (table.getTableStatus() == TableStatus.INACTIVE) {
            throw new BusinessRuleException("Cannot check in to an INACTIVE table");
        }
        table.setTableStatus(TableStatus.OCCUPIED);
        tableRepository.save(table);

        return mapper.toReservationResponse(reservationRepository.save(reservation));
    }

    @Override
    @Transactional
    public ReservationResponse complete(Long id) {
        Reservation reservation = getReservationOrThrow(id);
        if (reservation.getStatus() != ReservationStatus.CHECKED_IN) {
            throw new BusinessRuleException(
                "Only CHECKED_IN reservations can be completed (current status: " + reservation.getStatus() + ")"
            );
        }

        reservation.setStatus(ReservationStatus.COMPLETED);
        DiningTable table = reservation.getDiningTable();
        if (table.getTableStatus() != TableStatus.INACTIVE) {
            boolean otherCheckedIn = reservationRepository.existsByDiningTableTableIdAndStatusAndReservationIdNot(
                table.getTableId(),
                ReservationStatus.CHECKED_IN,
                id
            );
            if (!otherCheckedIn) {
                table.setTableStatus(TableStatus.AVAILABLE);
                tableRepository.save(table);
            }
        }

        return mapper.toReservationResponse(reservationRepository.save(reservation));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Reservation reservation = getReservationOrThrow(id);
        reservationRepository.delete(reservation);
    }

    private void validateTimeWindow(LocalDate date, LocalTime startTime, LocalTime endTime) {
        LocalDate today = LocalDate.now(clock);
        if (date.isBefore(today)) {
            throw new BusinessRuleException(
                "Reservation date cannot be in the past",
                "reservationDate",
                "Reservation date must be today or in the future"
            );
        }
        if (!endTime.isAfter(startTime)) {
            throw new BusinessRuleException(
                "End time must be after start time",
                "endTime",
                "End time must be strictly after start time"
            );
        }
    }

    private void validateTableEligibility(DiningTable table, Integer guestCount) {
        if (table.getTableStatus() == TableStatus.INACTIVE) {
            throw new BusinessRuleException(
                "Table '" + table.getTableNumber() + "' is INACTIVE and cannot be booked",
                "tableId",
                "Inactive tables cannot be booked"
            );
        }
        if (guestCount > table.getSeatingCapacity()) {
            throw new BusinessRuleException(
                "Guest count (" + guestCount + ") exceeds table '" + table.getTableNumber()
                    + "' seating capacity (" + table.getSeatingCapacity() + ")",
                "guestCount",
                "Guest count exceeds table capacity of " + table.getSeatingCapacity()
            );
        }
    }

    private void ensureNoOverlap(
        Long tableId,
        String tableNumber,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        Long excludeReservationId
    ) {
        boolean overlaps = reservationRepository.existsOverlappingReservation(
            tableId,
            date,
            startTime,
            endTime,
            excludeReservationId
        );
        if (overlaps) {
            throw new ConflictException(
                "Table '" + tableNumber + "' already has an overlapping reservation on "
                    + date + " between " + startTime + " and " + endTime,
                "tableId",
                "Table is already booked for an overlapping time slot"
            );
        }
    }

    private String generateReservationCode(LocalDate date) {
        String prefix = "RSV-" + date.format(CODE_DATE_FORMAT) + "-";
        int nextSequence = reservationRepository.findMaxReservationCodeWithPrefix(prefix)
            .map(maxCode -> {
                String suffix = maxCode.substring(prefix.length());
                try {
                    return Integer.parseInt(suffix) + 1;
                } catch (NumberFormatException ex) {
                    return 1;
                }
            })
            .orElse(1);

        String candidate = String.format("%s%04d", prefix, nextSequence);
        while (reservationRepository.existsByReservationCodeIgnoreCase(candidate)) {
            nextSequence++;
            candidate = String.format("%s%04d", prefix, nextSequence);
        }
        return candidate;
    }

    private Reservation getReservationOrThrow(Long id) {
        return reservationRepository.findWithDetailsByReservationId(id)
            .orElseThrow(() -> new ResourceNotFoundException("Reservation not found with id: " + id));
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
