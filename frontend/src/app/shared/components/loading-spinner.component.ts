import { Component, input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  imports: [MatProgressSpinnerModule],
  template: `
    <div class="spinner-wrap">
      <mat-spinner [diameter]="diameter()" />
      @if (message()) {
        <p class="msg">{{ message() }}</p>
      }
    </div>
  `,
  styles: `
    .spinner-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 16px;
      gap: 12px;
    }
    .msg {
      margin: 0;
      color: var(--rms-muted);
      font-size: 0.9rem;
    }
  `,
})
export class LoadingSpinnerComponent {
  readonly diameter = input<number>(40);
  readonly message = input<string>('Loading data...');
}
