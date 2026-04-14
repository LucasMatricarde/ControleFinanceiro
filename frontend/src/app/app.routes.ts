import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        loadComponent: () =>
          import('./features/auth/login/login.component').then(m => m.LoginComponent),
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/auth/register/register.component').then(m => m.RegisterComponent),
      },
    ],
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./core/layout/shell/shell.component').then(m => m.ShellComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
      },
      {
        path: 'transactions',
        loadComponent: () =>
          import('./features/transactions/transactions-list/transactions-list.component')
            .then(m => m.TransactionsListComponent),
      },
      {
        path: 'cards',
        loadComponent: () =>
          import('./features/cards/cards.component').then(m => m.CardsComponent),
      },
      {
        path: 'forecasts',
        loadComponent: () =>
          import('./features/forecasts/forecasts.component').then(m => m.ForecastsComponent),
      },
      {
        path: 'settings/categories',
        loadComponent: () =>
          import('./features/settings/categories/settings-categories.component')
            .then(m => m.SettingsCategoriesComponent),
      },
      { path: 'settings', redirectTo: 'settings/categories', pathMatch: 'full' },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: '**', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: '/auth/login' },
];
