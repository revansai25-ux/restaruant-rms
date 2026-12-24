import { Routes } from '@angular/router';
import { customerResolver, numericIdGuard } from './core/resolvers/customer.resolver';
import { ShellComponent } from './layout/shell.component';

export const routes: Routes = [
  {
    path: '',
    component: ShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard — BistroRMS',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'menu',
        title: 'Menu Management — BistroRMS',
        loadComponent: () =>
          import('./features/menu/menu-page.component').then((m) => m.MenuPageComponent),
      },
      {
        path: 'tables',
        title: 'Dining Tables — BistroRMS',
        loadComponent: () =>
          import('./features/tables/tables-page.component').then((m) => m.TablesPageComponent),
      },
      {
        path: 'customers',
        title: 'Customers — BistroRMS',
        loadComponent: () =>
          import('./features/customers/customers-page.component').then((m) => m.CustomersPageComponent),
      },
      {
        path: 'customers/:id',
        title: 'Customer Details — BistroRMS',
        canActivate: [numericIdGuard],
        resolve: { customer: customerResolver },
        loadComponent: () =>
          import('./features/customers/customer-detail.component').then((m) => m.CustomerDetailComponent),
      },
      {
        path: 'reservations',
        title: 'Reservations — BistroRMS',
        loadComponent: () =>
          import('./features/reservations/reservations-page.component').then(
            (m) => m.ReservationsPageComponent
          ),
      },
      {
        path: 'reservations/new',
        title: 'New Reservation — BistroRMS',
        loadComponent: () =>
          import('./features/reservations/reservation-wizard.component').then(
            (m) => m.ReservationWizardComponent
          ),
      },
      {
        path: 'reservations/:id/edit',
        title: 'Edit Reservation — BistroRMS',
        canActivate: [numericIdGuard],
        loadComponent: () =>
          import('./features/reservations/reservation-wizard.component').then(
            (m) => m.ReservationWizardComponent
          ),
      },
      {
        path: 'api-console',
        title: 'API Verification Console — BistroRMS',
        loadComponent: () =>
          import('./features/api-console/api-console.component').then(
            (m) => m.ApiConsoleComponent
          ),
      },
      {
        path: 'not-found',
        title: 'Page Not Found — BistroRMS',
        loadComponent: () =>
          import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
      },
      { path: '**', redirectTo: 'not-found' },
    ],
  },
];
