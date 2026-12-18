import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <div class="page-header">
      <div class="title-block">
        @if (icon()) {
          <div class="icon-pill">
            <mat-icon>{{ icon() }}</mat-icon>
          </div>
        }
        <div>
          <h1 class="title">{{ title() }}</h1>
          @if (subtitle()) {
            <p class="subtitle">{{ subtitle() }}</p>
          }
        </div>
      </div>
      <div class="actions">
        <ng-content />
      </div>
    </div>
  `,
  styles: `
    .page-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 24px;
    }
    .title-block {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .icon-pill {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: var(--rms-brand-soft);
      color: var(--rms-brand);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .title {
      margin: 0;
      font-size: 1.5rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--rms-text);
    }
    .subtitle {
      margin: 4px 0 0;
      font-size: 0.9rem;
      color: var(--rms-muted);
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly icon = input<string>('');
}
