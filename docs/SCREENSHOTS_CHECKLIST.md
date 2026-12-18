# Screenshots Checklist for Evaluation Submission

Capture the following screenshots after starting MySQL, the Spring Boot backend (`http://localhost:8080`), and the Angular frontend (`http://localhost:4200`):

1. **Project Structure**: IDE or file explorer showing `/backend`, `/frontend`, `/docs`, `README.md`, and `.env.example`.
2. **Dashboard (`/dashboard`)**: KPI cards (Today's Reservations, Tables Available, Registered Customers, Active Menu Items), Table Occupancy chart, Today's Reservations list, and Upcoming Reservations.
3. **Create Operations**:
   - Creating a Menu Category / Menu Item via the reactive form dialog.
   - Creating a New Reservation through the 4-step Reservation Wizard (showing real-time availability results).
4. **Read / Search / Filter / Detail**:
   - Menu Items filtered by Category, Dietary Label, and Availability Status + Item Detail dialog.
   - Customer Details page (`/customers/:id`) displaying profile and Reservation History table.
   - Reservations switched to **Day View** showing chronological cards.
5. **Update Operation**:
   - Editing an existing reservation or menu item and showing the success snackbar.
6. **Delete / Cancel / Conflict Handling**:
   - Confirm Dialog when cancelling a reservation (slot freed).
   - Conflict / validation message shown clearly in UI (e.g., blocked delete of category with items or duplicate phone error mapped to form field).
7. **Postman API Evidence**:
   - `GET /api/dashboard/summary` (`200 OK`)
   - `POST /api/reservations` (`201 Created` + `Location` header)
   - `POST /api/reservations` overlapping slot (`409 Conflict`)
   - `POST /api/reservations` over-capacity (`422 Unprocessable Entity`)
   - `PUT /api/reservations/{id}` (`200 OK`)
   - `DELETE /api/menu-items/{id}` (`204 No Content`)
   - Swagger UI at `http://localhost:8080/swagger-ui.html`
8. **MySQL Database & Persistence Evidence**:
   - `SHOW TABLES;` showing strictly the 5 tables (`customer`, `dining_table`, `menu_category`, `menu_item`, `reservation`).
   - `SHOW CREATE TABLE reservation;` and `SHOW CREATE TABLE menu_item;` proving `PRIMARY KEY`, `UNIQUE`, `FOREIGN KEY ... ON DELETE RESTRICT`, `CHECK`, and indexes.
   - Row counts (`SELECT COUNT(*) ...`) and persistence verification after restarting Spring Boot.
