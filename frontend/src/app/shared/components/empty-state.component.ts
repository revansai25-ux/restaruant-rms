import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <div class="empty-state">
      <div class="icon-circle">
        <mat-icon>{{ icon() }}</mat-icon>
      </div>
      <h3>{{ title() }}</h3>
      <p>{{ message() }}</p>
      <div class="cta">
        <ng-content />
      </div>
    </div>
  `,
  styles: `
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: 48px 20px;
      color: var(--rms-muted);
    }
    .icon-circle {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: var(--rms-surface-alt);
      display: grid;
      place-items: center;
      margin-bottom: 12px;
      color: var(--rms-brand);
    }
    h3 {
      margin: 0 0 6px;
      font-size: 1.05rem;
      font-weight: 600;
      color: var(--rms-text);
    }
    p {
      margin: 0 0 16px;
      max-width: 420px;
      font-size: 0.9rem;
    }
  `,
})
export class EmptyStateComponent {
  readonly icon = input<string>('inbox');
  readonly title = input<string>('No records found');
  readonly message = input<string>('Try adjusting your search or create a new record.');
}
