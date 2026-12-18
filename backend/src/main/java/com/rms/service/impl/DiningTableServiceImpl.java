package com.rms.service.impl;

import com.rms.dto.request.DiningTableRequest;
import com.rms.dto.response.DiningTableResponse;
import com.rms.dto.response.PageResponse;
import com.rms.entity.DiningTable;
import com.rms.entity.TableStatus;
import com.rms.exception.ConflictException;
import com.rms.exception.ResourceNotFoundException;
import com.rms.mapper.EntityMapper;
import com.rms.repository.DiningTableRepository;
import com.rms.repository.ReservationRepository;
import com.rms.service.DiningTableService;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class DiningTableServiceImpl implements DiningTableService {

    private final DiningTableRepository tableRepository;
    private final ReservationRepository reservationRepository;
    private final EntityMapper mapper;
    private final Clock clock;

    public DiningTableServiceImpl(
        DiningTableRepository tableRepository,
        ReservationRepository reservationRepository,
        EntityMapper mapper,
        Clock clock
    ) {
        this.tableRepository = tableRepository;
        this.reservationRepository = reservationRepository;
        this.mapper = mapper;
        this.clock = clock;
    }

    @Override
    public PageResponse<DiningTableResponse> findAll(
        String q,
        TableStatus status,
        Integer minCapacity,
        Pageable pageable
    ) {
        String query = q == null ? null : q.trim();
        Page<DiningTableResponse> page = tableRepository.search(query, status, minCapacity, pageable)
            .map(mapper::toDiningTableResponse);
        return PageResponse.from(page);
    }

    @Override
    public DiningTableResponse findById(Long id) {
        return mapper.toDiningTableResponse(getTableOrThrow(id));
    }

    @Override
    @Transactional
    public DiningTableResponse create(DiningTableRequest request) {
        String normalizedNumber = request.tableNumber().trim().toUpperCase();
        if (tableRepository.existsByTableNumberIgnoreCase(normalizedNumber)) {
            throw new ConflictException(
                "Dining table '" + normalizedNumber + "' already exists",
                "tableNumber",
                "Table number must be unique"
            );
        }

        DiningTable table = new DiningTable();
        table.setTableNumber(normalizedNumber);
        table.setSeatingCapacity(request.seatingCapacity());
        table.setSectionName(request.sectionName().trim());
        table.setTableStatus(request.tableStatus());

        return mapper.toDiningTableResponse(tableRepository.save(table));
    }

    @Override
    @Transactional
    public DiningTableResponse update(Long id, DiningTableRequest request) {
        DiningTable table = getTableOrThrow(id);
        String normalizedNumber = request.tableNumber().trim().toUpperCase();
        if (tableRepository.existsByTableNumberIgnoreCaseAndTableIdNot(normalizedNumber, id)) {
            throw new ConflictException(
                "Dining table '" + normalizedNumber + "' already exists",
                "tableNumber",
                "Table number must be unique"
            );
        }

        table.setTableNumber(normalizedNumber);
        table.setSeatingCapacity(request.seatingCapacity());
        table.setSectionName(request.sectionName().trim());
        table.setTableStatus(request.tableStatus());

        return mapper.toDiningTableResponse(tableRepository.save(table));
    }

    @Override
    @Transactional
    public DiningTableResponse deactivate(Long id) {
        DiningTable table = getTableOrThrow(id);
        table.setTableStatus(TableStatus.INACTIVE);
        return mapper.toDiningTableResponse(tableRepository.save(table));
    }

    @Override
    @Transactional
    public DiningTableResponse updateStatus(Long id, TableStatus status) {
        DiningTable table = getTableOrThrow(id);
        table.setTableStatus(status);
        return mapper.toDiningTableResponse(tableRepository.save(table));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        DiningTable table = getTableOrThrow(id);
        LocalDate today = LocalDate.now(clock);
        LocalTime now = LocalTime.now(clock);

        if (reservationRepository.existsFutureNonCancelledByTable(id, today, now)) {
            throw new ConflictException(
                "Cannot delete table '" + table.getTableNumber()
                    + "' because it has future non-cancelled reservations. Deactivate the table instead."
            );
        }
        if (reservationRepository.existsByDiningTableTableId(id)) {
            throw new ConflictException(
                "Cannot delete table '" + table.getTableNumber()
                    + "' because it is referenced by existing reservation records. Deactivate the table instead."
            );
        }
        tableRepository.delete(table);
    }

    private DiningTable getTableOrThrow(Long id) {
        return tableRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Dining table not found with id: " + id));
    }
}
