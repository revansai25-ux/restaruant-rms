import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="badge" [class]="variantClass()">
      <span class="dot"></span>
      {{ formattedLabel() }}
    </span>
  `,
  styles: `
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.02em;
      white-space: nowrap;
    }
    .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: currentColor;
    }
    .success { background: rgba(22, 163, 74, 0.14); color: #15803d; }
    .info    { background: rgba(37, 99, 235, 0.14); color: #1d4ed8; }
    .warning { background: rgba(217, 119, 6, 0.15); color: #b45309; }
    .danger  { background: rgba(220, 38, 38, 0.14); color: #b91c1c; }
    .purple  { background: rgba(147, 51, 234, 0.14); color: #7e22ce; }
    .neutral { background: rgba(100, 116, 139, 0.16); color: #475569; }

    :host-context(html.dark-theme) .success { color: #4ade80; }
    :host-context(html.dark-theme) .info    { color: #60a5fa; }
    :host-context(html.dark-theme) .warning { color: #fbbf24; }
    :host-context(html.dark-theme) .danger  { color: #f87171; }
    :host-context(html.dark-theme) .purple  { color: #c084fc; }
    :host-context(html.dark-theme) .neutral { color: #cbd5e1; }
  `,
})
export class StatusBadgeComponent {
  readonly value = input.required<string>();
  readonly label = input<string | null>(null);

  readonly formattedLabel = computed(() => {
    const custom = this.label();
    if (custom) {
      return custom;
    }
    return this.value().replace(/_/g, ' ');
  });

  readonly variantClass = computed(() => {
    switch (this.value().toUpperCase()) {
      case 'AVAILABLE':
      case 'ACTIVE':
      case 'COMPLETED':
      case 'VEG':
      case 'VEGAN':
        return 'success';
      case 'BOOKED':
      case 'RESERVED':
      case 'GLUTEN_FREE':
        return 'info';
      case 'CHECKED_IN':
      case 'OCCUPIED':
        return 'warning';
      case 'CANCELLED':
      case 'UNAVAILABLE':
      case 'NON_VEG':
      case 'NO_SHOW':
        return 'danger';
      case 'INACTIVE':
      case 'NONE':
      default:
        return 'neutral';
    }
  });
}
