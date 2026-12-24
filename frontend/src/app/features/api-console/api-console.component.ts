import { HttpClient, HttpContext, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import { SKIP_ERROR_TOAST } from '../../core/interceptors/http-error-loading.interceptor';
import { ApiService } from '../../core/services/api.service';
import { NotificationService } from '../../core/services/notification.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface ApiCheckResult {
  id: number;
  title: string;
  method: HttpMethod;
  url: string;
  expectedStatus: number;
  actualStatus: number | null;
  passed: boolean | null;
  durationMs: number | null;
  locationHeader: string | null;
  requestBody: string | null;
  responseBody: string;
  note: string;
}

@Component({
  selector: 'app-api-console',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, PageHeaderComponent],
  template: `
    <app-page-header
      title="Live API Verification Console"
      subtitle="Execute live HTTP requests against the Spring Boot REST API and inspect real status codes & JSON responses"
      icon="terminal"
    >
      <a
        mat-stroked-button
        [href]="swaggerUrl"
        target="_blank"
        rel="noopener"
      >
        <mat-icon>open_in_new</mat-icon>
        Open Swagger UI
      </a>
      <button mat-stroked-button (click)="clearResults()" [disabled]="running() || results().length === 0">
        <mat-icon>clear_all</mat-icon>
        Clear
      </button>
      <button mat-flat-button color="primary" (click)="runAllChecks()" [disabled]="running()">
        <mat-icon>{{ running() ? 'hourglass_top' : 'play_arrow' }}</mat-icon>
        {{ running() ? 'Running Checks...' : 'Run All 9 API Checks' }}
      </button>
    </app-page-header>

    <!-- Summary Strip -->
    <div class="rms-card summary-strip">
      <div class="summary-left">
        <div class="endpoint-chip">
          <mat-icon>dns</mat-icon>
          <span>Base URL: <code>{{ baseUrl }}</code></span>
        </div>
        <div class="endpoint-chip">
          <mat-icon>calendar_today</mat-icon>
          <span>Test Slot Date: <code>{{ testDate }}</code></span>
        </div>
      </div>

      @if (results().length > 0) {
        <div class="summary-badges">
          <span class="pill" [class.pill-pass]="failedCount() === 0" [class.pill-fail]="failedCount() > 0">
            <mat-icon>{{ failedCount() === 0 ? 'check_circle' : 'error' }}</mat-icon>
            {{ passedCount() }} / {{ results().length }} Passed
          </span>
          <span class="pill pill-neutral">
            <mat-icon>speed</mat-icon>
            {{ totalDurationMs() }} ms total
          </span>
        </div>
      }
    </div>

    @if (results().length === 0 && !running()) {
      <div class="rms-card empty-box">
        <mat-icon class="big-icon">api</mat-icon>
        <h2>Ready to Test All REST Endpoints Live</h2>
        <p>
          Click <strong>Run All 9 API Checks</strong> above to execute real <code>GET</code>,
          <code>POST (201, 409 overlap, 422 capacity, 400 validation)</code>, <code>PUT (200)</code>,
          <code>PATCH cancel (200)</code>, and <code>DELETE (204)</code> requests directly against
          your running Spring Boot + MySQL backend. Temporary test rows are automatically cleaned up.
        </p>
        <button mat-flat-button color="primary" (click)="runAllChecks()">
          <mat-icon>play_arrow</mat-icon>
          Run All 9 API Checks
        </button>
      </div>
    } @else {
      <div class="checks-grid">
        @for (item of results(); track item.id) {
          <div class="rms-card check-card" [class.card-pass]="item.passed === true" [class.card-fail]="item.passed === false">
            <div class="card-top">
              <div class="top-left">
                <span class="method-badge" [class]="'m-' + item.method.toLowerCase()">
                  {{ item.method }}
                </span>
                <span class="check-title">{{ item.id }}. {{ item.title }}</span>
              </div>
              <div class="top-right">
                @if (item.actualStatus !== null) {
                  <span
                    class="status-pill"
                    [class.st-2xx]="item.actualStatus >= 200 && item.actualStatus < 300"
                    [class.st-409]="item.actualStatus === 409"
                    [class.st-4xx]="item.actualStatus >= 400 && item.actualStatus !== 409"
                  >
                    HTTP {{ item.actualStatus }}
                  </span>
                }
                <span class="result-tag" [class.tag-pass]="item.passed" [class.tag-fail]="item.passed === false">
                  {{ item.passed ? 'PASS' : 'FAIL' }}
                </span>
                @if (item.durationMs !== null) {
                  <span class="ms">{{ item.durationMs }}ms</span>
                }
              </div>
            </div>

            <div class="url-bar">
              <code>{{ item.method }} {{ item.url }}</code>
              @if (item.locationHeader) {
                <div class="location-line">Location: <code>{{ item.locationHeader }}</code></div>
              }
            </div>

            <div class="note-line">{{ item.note }}</div>

            <div class="payload-grid" [class.single-col]="!item.requestBody">
              @if (item.requestBody) {
                <div class="code-pane">
                  <div class="pane-label">Request JSON</div>
                  <pre>{{ item.requestBody }}</pre>
                </div>
              }
              <div class="code-pane">
                <div class="pane-label">
                  Response JSON (Expected HTTP {{ item.expectedStatus }})
                </div>
                <pre>{{ item.responseBody }}</pre>
              </div>
            </div>
          </div>
        }
      </div>
    }
  `,
  styles: `
    .summary-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding: 14px 18px;
      margin-bottom: 20px;
    }
    .summary-left, .summary-badges {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }
    .endpoint-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.86rem;
      color: var(--rms-muted);
    }
    .endpoint-chip mat-icon { font-size: 18px; width: 18px; height: 18px; color: var(--rms-brand); }
    .endpoint-chip code {
      background: var(--rms-surface-alt);
      padding: 2px 7px;
      border-radius: 6px;
      color: var(--rms-text);
      font-weight: 600;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 0.84rem;
      font-weight: 700;
    }
    .pill mat-icon { font-size: 17px; width: 17px; height: 17px; }
    .pill-pass { background: rgba(22, 163, 74, 0.14); color: #15803d; }
    .pill-fail { background: rgba(220, 38, 38, 0.14); color: #b91c1c; }
    .pill-neutral { background: var(--rms-surface-alt); color: var(--rms-muted); }

    .empty-box {
      padding: 52px 24px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }
    .big-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
      color: var(--rms-brand);
    }
    .empty-box h2 { margin: 0; font-size: 1.2rem; }
    .empty-box p {
      margin: 0 0 8px;
      max-width: 640px;
      color: var(--rms-muted);
      line-height: 1.55;
    }
    .empty-box code {
      background: var(--rms-surface-alt);
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 0.86rem;
    }

    .checks-grid {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .check-card {
      padding: 16px 18px;
      border-left: 4px solid var(--rms-border);
    }
    .card-pass { border-left-color: #16a34a; }
    .card-fail { border-left-color: #dc2626; }

    .card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 10px;
    }
    .top-left, .top-right {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .method-badge {
      padding: 3px 9px;
      border-radius: 6px;
      font-family: monospace;
      font-weight: 700;
      font-size: 0.78rem;
      letter-spacing: 0.03em;
    }
    .m-get    { background: rgba(22, 163, 74, 0.14); color: #15803d; }
    .m-post   { background: rgba(217, 119, 6, 0.16); color: #b45309; }
    .m-put    { background: rgba(37, 99, 235, 0.14); color: #1d4ed8; }
    .m-patch  { background: rgba(147, 51, 234, 0.14); color: #7e22ce; }
    .m-delete { background: rgba(220, 38, 38, 0.14); color: #b91c1c; }

    .check-title { font-weight: 700; font-size: 0.96rem; }
    .status-pill {
      padding: 3px 9px;
      border-radius: 6px;
      font-family: monospace;
      font-size: 0.78rem;
      font-weight: 700;
    }
    .st-2xx { background: rgba(22, 163, 74, 0.14); color: #15803d; }
    .st-409 { background: rgba(217, 119, 6, 0.16); color: #b45309; }
    .st-4xx { background: rgba(220, 38, 38, 0.14); color: #b91c1c; }

    .result-tag {
      padding: 3px 8px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.04em;
    }
    .tag-pass { background: #16a34a; color: #ffffff; }
    .tag-fail { background: #dc2626; color: #ffffff; }
    .ms { font-size: 0.78rem; color: var(--rms-muted); font-family: monospace; }

    .url-bar {
      background: var(--rms-surface-alt);
      padding: 8px 12px;
      border-radius: 8px;
      font-size: 0.82rem;
      margin-bottom: 8px;
      overflow-x: auto;
    }
    .location-line {
      margin-top: 4px;
      color: #15803d;
      font-size: 0.78rem;
      font-weight: 600;
    }
    .note-line {
      font-size: 0.84rem;
      color: var(--rms-muted);
      margin-bottom: 10px;
    }
    .payload-grid {
      display: grid;
      grid-template-columns: 1fr 1.3fr;
      gap: 12px;
    }
    .payload-grid.single-col {
      grid-template-columns: 1fr;
    }
    @media (max-width: 900px) {
      .payload-grid { grid-template-columns: 1fr; }
    }
    .code-pane {
      border: 1px solid var(--rms-border);
      border-radius: 8px;
      overflow: hidden;
      background: #0f172a;
      color: #e2e8f0;
    }
    .pane-label {
      padding: 6px 10px;
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      background: #1e293b;
      color: #94a3b8;
      border-bottom: 1px solid #334155;
    }
    .code-pane pre {
      margin: 0;
      padding: 10px 12px;
      font-size: 0.78rem;
      line-height: 1.45;
      max-height: 220px;
      overflow: auto;
      white-space: pre-wrap;
      word-break: break-word;
    }
  `,
})
export class ApiConsoleComponent {
  private readonly http = inject(HttpClient);
  private readonly apiService = inject(ApiService);
  private readonly notification = inject(NotificationService);

  readonly baseUrl = this.apiService.getBaseUrl();
  readonly swaggerUrl = this.baseUrl.replace(/\/api$/, '') + '/swagger-ui.html';
  readonly testDate = this.futureDateIso(10);

  readonly running = signal(false);
  readonly results = signal<ApiCheckResult[]>([]);

  readonly passedCount = computed(() => this.results().filter((r) => r.passed === true).length);
  readonly failedCount = computed(() => this.results().filter((r) => r.passed === false).length);
  readonly totalDurationMs = computed(() =>
    this.results().reduce((sum, r) => sum + (r.durationMs ?? 0), 0)
  );

  clearResults(): void {
    this.results.set([]);
  }

  async runAllChecks(): Promise<void> {
    this.running.set(true);
    this.results.set([]);

    let createdReservationId: number | null = null;
    let targetTableId = 4;
    let targetCustomerId = 1;
    let targetTableCapacity = 4;

    try {
      // Discover an existing customer & active table dynamically so checks work on any DB state
      const custResp = await this.execute(
        1,
        'GET — Dashboard Summary',
        'GET',
        '/dashboard/summary',
        200,
        null,
        'Retrieves today counts, table occupancy, customer/menu KPIs, and upcoming reservations.'
      );
      this.pushResult(custResp.result);

      const availResp = await this.execute(
        2,
        'GET — Check Table Availability',
        'GET',
        `/reservations/availability?date=${this.testDate}&startTime=18:00:00&endTime=19:30:00&guests=4`,
        200,
        null,
        'Returns active, non-overlapping tables with seatingCapacity >= 4 (excludes INACTIVE tables).'
      );
      this.pushResult(availResp.result);

      if (Array.isArray(availResp.body) && availResp.body.length > 0) {
        const picked = availResp.body[0] as { tableId: number; seatingCapacity: number };
        targetTableId = picked.tableId;
        targetTableCapacity = picked.seatingCapacity;
      }

      // Fetch first valid customer ID
      try {
        const cList = await firstValueFrom(
          this.http.get<{ content: Array<{ customerId: number }> }>(`${this.baseUrl}/customers?size=1`, {
            context: new HttpContext().set(SKIP_ERROR_TOAST, true),
          })
        );
        if (cList.content.length > 0) {
          targetCustomerId = cList.content[0].customerId;
        }
      } catch {
        // fall back to customerId 1
      }

      const createPayload = {
        customerId: targetCustomerId,
        tableId: targetTableId,
        reservationDate: this.testDate,
        startTime: '18:00:00',
        endTime: '19:30:00',
        guestCount: Math.min(4, targetTableCapacity),
        specialRequest: 'Live API Console verification booking',
      };
      const createResp = await this.execute(
        3,
        'POST — Create Reservation (Valid Booking)',
        'POST',
        '/reservations',
        201,
        createPayload,
        'Creates a conflict-free BOOKED reservation and returns HTTP 201 Created + Location header.'
      );
      this.pushResult(createResp.result);
      if (createResp.body && typeof createResp.body === 'object' && 'reservationId' in createResp.body) {
        createdReservationId = (createResp.body as { reservationId: number }).reservationId;
      }

      const overlapResp = await this.execute(
        4,
        'POST — Reject Overlapping Reservation (Business Rule 1)',
        'POST',
        '/reservations',
        409,
        {
          customerId: targetCustomerId,
          tableId: targetTableId,
          reservationDate: this.testDate,
          startTime: '19:00:00',
          endTime: '20:30:00',
          guestCount: 2,
        },
        'Attempts an overlapping slot on the same table and verifies HTTP 409 Conflict with fieldErrors.'
      );
      this.pushResult(overlapResp.result);

      const overCapResp = await this.execute(
        5,
        'POST — Reject Over-Capacity Booking (Business Rule 2)',
        'POST',
        '/reservations',
        422,
        {
          customerId: targetCustomerId,
          tableId: targetTableId,
          reservationDate: this.testDate,
          startTime: '20:00:00',
          endTime: '21:30:00',
          guestCount: Math.min(20, targetTableCapacity + 4),
        },
        `Requests more guests than table capacity (${targetTableCapacity}) and verifies HTTP 422.`
      );
      this.pushResult(overCapResp.result);

      const invalidResp = await this.execute(
        6,
        'POST — Reject Invalid Customer Input (Bean Validation)',
        'POST',
        '/customers',
        400,
        {
          customerName: 'A',
          phone: '12345',
          email: 'not-an-email',
        },
        'Submits malformed fields and verifies HTTP 400 Bad Request with field-level validation errors.'
      );
      this.pushResult(invalidResp.result);

      if (createdReservationId !== null) {
        const updateResp = await this.execute(
          7,
          `PUT — Update Reservation #${createdReservationId} (Exclude Self)`,
          'PUT',
          `/reservations/${createdReservationId}`,
          200,
          {
            customerId: targetCustomerId,
            tableId: targetTableId,
            reservationDate: this.testDate,
            startTime: '18:30:00',
            endTime: '20:00:00',
            guestCount: Math.min(4, targetTableCapacity),
            specialRequest: 'Shifted +30 mins via PUT (self excluded from overlap check)',
          },
          'Updates the reservation time window; overlap query excludes the edited ID and returns 200 OK.'
        );
        this.pushResult(updateResp.result);

        const cancelResp = await this.execute(
          8,
          `PATCH — Cancel Reservation #${createdReservationId} (Frees Slot)`,
          'PATCH',
          `/reservations/${createdReservationId}/cancel`,
          200,
          null,
          'Transitions status to CANCELLED (HTTP 200 OK), immediately releasing the time interval.'
        );
        this.pushResult(cancelResp.result);

        const deleteResp = await this.execute(
          9,
          `DELETE — Remove Test Reservation #${createdReservationId}`,
          'DELETE',
          `/reservations/${createdReservationId}`,
          204,
          null,
          'Cleans up the temporary verification record and confirms HTTP 204 No Content.'
        );
        this.pushResult(deleteResp.result);
      }

      if (this.failedCount() === 0) {
        this.notification.success(`All ${this.passedCount()} live API verification checks passed!`);
      } else {
        this.notification.error(`${this.failedCount()} API check(s) failed — inspect details below.`);
      }
    } finally {
      this.running.set(false);
    }
  }

  private pushResult(result: ApiCheckResult): void {
    this.results.update((list) => [...list, result]);
  }

  private async execute(
    id: number,
    title: string,
    method: HttpMethod,
    path: string,
    expectedStatus: number,
    payload: unknown,
    note: string
  ): Promise<{ result: ApiCheckResult; body: unknown }> {
    const url = `${this.baseUrl}${path}`;
    const start = performance.now();
    const context = new HttpContext().set(SKIP_ERROR_TOAST, true);

    try {
      const response = (await firstValueFrom(
        this.http.request(method, url, {
          body: payload ?? undefined,
          observe: 'response',
          context,
        })
      )) as HttpResponse<unknown>;

      const durationMs = Math.round(performance.now() - start);
      const formattedBody =
        response.body === null || response.body === undefined
          ? '(empty body)'
          : JSON.stringify(response.body, null, 2);

      return {
        body: response.body,
        result: {
          id,
          title,
          method,
          url,
          expectedStatus,
          actualStatus: response.status,
          passed: response.status === expectedStatus,
          durationMs,
          locationHeader: response.headers.get('Location'),
          requestBody: payload ? JSON.stringify(payload, null, 2) : null,
          responseBody: formattedBody,
          note,
        },
      };
    } catch (err) {
      const durationMs = Math.round(performance.now() - start);
      const httpErr = err as HttpErrorResponse;
      const formattedErr =
        httpErr.error && typeof httpErr.error === 'object'
          ? JSON.stringify(httpErr.error, null, 2)
          : String(httpErr.message || 'Connection failed');

      return {
        body: httpErr.error,
        result: {
          id,
          title,
          method,
          url,
          expectedStatus,
          actualStatus: httpErr.status,
          passed: httpErr.status === expectedStatus,
          durationMs,
          locationHeader: null,
          requestBody: payload ? JSON.stringify(payload, null, 2) : null,
          responseBody: formattedErr,
          note,
        },
      };
    }
  }

  private futureDateIso(daysAhead: number): string {
    const dt = new Date();
    dt.setDate(dt.getDate() + daysAhead);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
