import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ReservationService } from './rms.services';

describe('ReservationService', () => {
  let service: ReservationService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReservationService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('calls GET /api/reservations/availability with query parameters', () => {
    service
      .checkAvailability({
        date: '2026-12-20',
        startTime: '18:00:00',
        endTime: '19:30:00',
        guests: 4,
      })
      .subscribe((tables) => {
        expect(tables.length).toBe(1);
        expect(tables[0].tableNumber).toBe('T04');
      });

    const req = httpMock.expectOne(
      `${environment.apiBaseUrl}/reservations/availability?date=2026-12-20&startTime=18:00:00&endTime=19:30:00&guests=4`
    );
    expect(req.request.method).toBe('GET');
    req.flush([
      { tableId: 4, tableNumber: 'T04', seatingCapacity: 4, sectionName: 'Main Hall', tableStatus: 'AVAILABLE' },
    ]);
  });

  it('calls PATCH /api/reservations/{id}/cancel', () => {
    service.cancel(7).subscribe((res) => {
      expect(res.status).toBe('CANCELLED');
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/reservations/7/cancel`);
    expect(req.request.method).toBe('PATCH');
    req.flush({ reservationId: 7, status: 'CANCELLED' });
  });
});
