import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ApiService } from '../core/services/api.service';
import { LoadingService } from '../core/services/loading.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  template: `
    <mat-sidenav-container class="shell-container">
      <mat-sidenav
        #drawer
        class="shell-sidenav"
        [mode]="isMobile() ? 'over' : 'side'"
        [opened]="!isMobile()"
      >
        <div class="brand">
          <div class="brand-logo">
            <mat-icon>restaurant</mat-icon>
          </div>
          <div>
            <div class="brand-name">BistroRMS</div>
            <div class="brand-tag">Single-Location Edition</div>
          </div>
        </div>

        <mat-nav-list class="nav-list">
          @for (item of navItems; track item.route) {
            <a
              mat-list-item
              [routerLink]="item.route"
              routerLinkActive="active-nav"
              (click)="isMobile() && drawer.close()"
            >
              <mat-icon matListItemIcon>{{ item.icon }}</mat-icon>
              <span matListItemTitle>{{ item.label }}</span>
            </a>
          }
        </mat-nav-list>

        <div class="sidenav-footer">
          <a
            mat-stroked-button
            class="full-width"
            [href]="swaggerUrl"
            target="_blank"
            rel="noopener"
          >
            <mat-icon>api</mat-icon>
            Swagger API Docs
          </a>
        </div>
      </mat-sidenav>

      <mat-sidenav-content class="shell-content">
        <mat-toolbar class="top-toolbar">
          @if (isMobile()) {
            <button mat-icon-button (click)="drawer.toggle()" aria-label="Toggle navigation">
              <mat-icon>menu</mat-icon>
            </button>
          }
          <span class="toolbar-title">Restaurant Reservation &amp; Menu Console</span>
          <span class="spacer"></span>

          <a
            mat-flat-button
            color="primary"
            routerLink="/reservations/new"
            class="quick-book-btn"
          >
            <mat-icon>add</mat-icon>
            <span>New Booking</span>
          </a>

          <button
            mat-icon-button
            (click)="toggleTheme()"
            [matTooltip]="darkMode() ? 'Switch to light mode' : 'Switch to dark mode'"
            aria-label="Toggle color theme"
          >
            <mat-icon>{{ darkMode() ? 'light_mode' : 'dark_mode' }}</mat-icon>
          </button>
        </mat-toolbar>

        @if (loadingService.isLoading()) {
          <mat-progress-bar mode="indeterminate" class="global-loader" />
        }

        <main class="main-body">
          <router-outlet />
        </main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: `
    .shell-container {
      height: 100vh;
      background: var(--rms-bg);
    }
    .shell-sidenav {
      width: 256px;
      background: var(--rms-surface);
      border-right: 1px solid var(--rms-border);
      display: flex;
      flex-direction: column;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 20px 18px 16px;
      border-bottom: 1px solid var(--rms-border);
    }
    .brand-logo {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: linear-gradient(135deg, #ea580c, #c2410c);
      color: #ffffff;
      display: grid;
      place-items: center;
    }
    .brand-name {
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--rms-text);
    }
    .brand-tag {
      font-size: 0.72rem;
      color: var(--rms-muted);
    }
    .nav-list {
      padding: 12px 10px;
    }
    .nav-list a {
      border-radius: 10px;
      margin-bottom: 4px;
      color: var(--rms-text);
    }
    .active-nav {
      background: var(--rms-brand-soft) !important;
      color: var(--rms-brand) !important;
      font-weight: 600;
    }
    .active-nav mat-icon {
      color: var(--rms-brand) !important;
    }
    .sidenav-footer {
      padding: 16px;
      margin-top: auto;
      border-top: 1px solid var(--rms-border);
    }
    .shell-content {
      display: flex;
      flex-direction: column;
      background: var(--rms-bg);
    }
    .top-toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--rms-surface);
      border-bottom: 1px solid var(--rms-border);
      gap: 8px;
    }
    .toolbar-title {
      font-size: 1rem;
      font-weight: 600;
      color: var(--rms-text);
    }
    .spacer {
      flex: 1 1 auto;
    }
    .quick-book-btn {
      margin-right: 4px;
    }
    .global-loader {
      position: sticky;
      top: 64px;
      z-index: 25;
    }
    .main-body {
      padding: 24px;
      max-width: 1400px;
      width: 100%;
      margin: 0 auto;
    }
    @media (max-width: 600px) {
      .main-body {
        padding: 16px;
      }
      .toolbar-title {
        font-size: 0.9rem;
      }
    }
  `,
})
export class ShellComponent {
  readonly loadingService = inject(LoadingService);
  private readonly apiService = inject(ApiService);
  private readonly breakpointObserver = inject(BreakpointObserver);

  readonly swaggerUrl = this.apiService.getBaseUrl().replace(/\/api$/, '') + '/swagger-ui.html';
  readonly isMobile = signal(false);
  readonly darkMode = signal(false);

  readonly navItems: NavItem[] = [
    { label: 'Dashboard', route: '/dashboard', icon: 'dashboard' },
    { label: 'Reservations', route: '/reservations', icon: 'event_seat' },
    { label: 'Menu Management', route: '/menu', icon: 'restaurant_menu' },
    { label: 'Dining Tables', route: '/tables', icon: 'table_restaurant' },
    { label: 'Customers', route: '/customers', icon: 'people' },
    { label: 'API Console', route: '/api-console', icon: 'terminal' },
  ];

  constructor() {
    this.breakpointObserver.observe([Breakpoints.Handset, '(max-width: 960px)']).subscribe((res) => {
      this.isMobile.set(res.matches);
    });

    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('rms-theme') : null;
    if (saved === 'dark') {
      this.setTheme(true);
    }
  }

  toggleTheme(): void {
    this.setTheme(!this.darkMode());
  }

  private setTheme(dark: boolean): void {
    this.darkMode.set(dark);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark-theme', dark);
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('rms-theme', dark ? 'dark' : 'light');
    }
  }
}
