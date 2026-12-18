package com.rms;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.rms.entity.Customer;
import com.rms.entity.DiningTable;
import com.rms.entity.TableStatus;
import com.rms.repository.CustomerRepository;
import com.rms.repository.DiningTableRepository;
import com.rms.repository.ReservationRepository;
import java.time.LocalDate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RestaurantRmsIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private DiningTableRepository tableRepository;

    @Autowired
    private CustomerRepository customerRepository;

    private Customer customer;
    private DiningTable table4;

    @BeforeEach
    void setUp() {
        reservationRepository.deleteAll();
        tableRepository.deleteAll();
        customerRepository.deleteAll();

        customer = customerRepository.save(
            new Customer(null, "Integration Guest", "9000011111", "guest@example.com", null)
        );
        table4 = tableRepository.save(
            new DiningTable(null, "T40", 4, "Main Hall", TableStatus.AVAILABLE)
        );
    }

    @Test
    @DisplayName("Full booking lifecycle: create (201), overlap (409), over-capacity (422), cancel frees slot, rebook succeeds")
    void fullReservationLifecycleAndConflictHandling() throws Exception {
        String tomorrow = LocalDate.now().plusDays(1).toString();
        String bookingPayload = """
            {
              "customerId": %d,
              "tableId": %d,
              "reservationDate": "%s",
              "startTime": "18:00:00",
              "endTime": "19:30:00",
              "guestCount": 4,
              "specialRequest": "Corner booth"
            }
            """.formatted(customer.getCustomerId(), table4.getTableId(), tomorrow);

        // 1. Create reservation -> 201 Created + Location header
        MvcResult createdResult = mockMvc.perform(post("/api/reservations")
                .contentType(MediaType.APPLICATION_JSON)
                .content(bookingPayload))
            .andExpect(status().isCreated())
            .andExpect(header().string("Location", containsString("/api/reservations/")))
            .andExpect(jsonPath("$.status", is("BOOKED")))
            .andExpect(jsonPath("$.tableNumber", is("T40")))
            .andReturn();

        JsonNode createdJson = objectMapper.readTree(createdResult.getResponse().getContentAsString());
        long reservationId = createdJson.get("reservationId").asLong();

        // 2. Overlapping booking -> 409 Conflict
        String overlapPayload = """
            {
              "customerId": %d,
              "tableId": %d,
              "reservationDate": "%s",
              "startTime": "19:00:00",
              "endTime": "20:30:00",
              "guestCount": 2
            }
            """.formatted(customer.getCustomerId(), table4.getTableId(), tomorrow);

        mockMvc.perform(post("/api/reservations")
                .contentType(MediaType.APPLICATION_JSON)
                .content(overlapPayload))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.status", is(409)))
            .andExpect(jsonPath("$.message", containsString("overlapping")));

        // 3. Over-capacity booking -> 422
        String overCapacityPayload = """
            {
              "customerId": %d,
              "tableId": %d,
              "reservationDate": "%s",
              "startTime": "20:00:00",
              "endTime": "21:30:00",
              "guestCount": 8
            }
            """.formatted(customer.getCustomerId(), table4.getTableId(), tomorrow);

        mockMvc.perform(post("/api/reservations")
                .contentType(MediaType.APPLICATION_JSON)
                .content(overCapacityPayload))
            .andExpect(status().is(422))
            .andExpect(jsonPath("$.status", is(422)))
            .andExpect(jsonPath("$.fieldErrors[0].field", is("guestCount")));

        // 4. Cancel reservation -> 200 CANCELLED
        mockMvc.perform(patch("/api/reservations/{id}/cancel", reservationId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status", is("CANCELLED")));

        // 5. Availability now includes T40 again
        mockMvc.perform(get("/api/reservations/availability")
                .param("date", tomorrow)
                .param("startTime", "18:00:00")
                .param("endTime", "19:30:00")
                .param("guests", "4"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(1)))
            .andExpect(jsonPath("$[0].tableNumber", is("T40")));

        // 6. Rebooking the freed slot succeeds -> 201
        mockMvc.perform(post("/api/reservations")
                .contentType(MediaType.APPLICATION_JSON)
                .content(bookingPayload))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status", is("BOOKED")));
    }

    @Test
    @DisplayName("Validation error returns 400 with fieldErrors array and Dashboard summary returns 200")
    void validationErrorsAndDashboardEndpoint() throws Exception {
        String invalidCustomer = """
            {
              "customerName": "A",
              "phone": "12345",
              "email": "not-an-email"
            }
            """;

        mockMvc.perform(post("/api/customers")
                .contentType(MediaType.APPLICATION_JSON)
                .content(invalidCustomer))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.status", is(400)))
            .andExpect(jsonPath("$.fieldErrors", hasSize(3)));

        mockMvc.perform(get("/api/dashboard/summary"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalCustomers", is(1)))
            .andExpect(jsonPath("$.tableOccupancy.totalTables", is(1)));
    }
}
