import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    <div class="rms-card not-found-card">
      <div class="code">404</div>
      <h1>Page Not Found</h1>
      <p>The page or resource you requested does not exist in BistroRMS.</p>
      <a mat-flat-button color="primary" routerLink="/dashboard">
        <mat-icon>dashboard</mat-icon>
        Return to Dashboard
      </a>
    </div>
  `,
  styles: `
    .not-found-card {
      max-width: 480px;
      margin: 60px auto;
      padding: 40px 28px;
      text-align: center;
    }
    .code {
      font-size: 4rem;
      font-weight: 800;
      color: var(--rms-brand);
      line-height: 1;
    }
    h1 { margin: 12px 0 8px; font-size: 1.4rem; }
    p { color: var(--rms-muted); margin: 0 0 24px; }
  `,
})
export class NotFoundComponent {}
