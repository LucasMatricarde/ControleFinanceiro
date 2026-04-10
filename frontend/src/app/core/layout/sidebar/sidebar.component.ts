import { Component, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';

interface NavItem {
  label: string;
  icon: string;
  route: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, MatIconModule, MatButtonModule, MatTooltipModule],
  template: `
    <aside class="flex flex-col h-full bg-surface-800 text-white w-64 py-6">
      <!-- Logo -->
      <div class="px-6 mb-8">
        <h2 class="text-xl font-bold text-primary-500">FinanceApp</h2>
        <p class="text-xs text-slate-400 mt-1">Controle Financeiro</p>
      </div>

      <!-- Navigation -->
      <nav class="flex-1 px-3 space-y-1">
        @for (item of navItems; track item.route) {
          <a [routerLink]="item.route"
             routerLinkActive="bg-primary-600 text-white"
             [routerLinkActiveOptions]="{ exact: item.route === '/' }"
             class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-300 hover:bg-surface-700 hover:text-white transition-colors">
            <mat-icon class="text-xl">{{ item.icon }}</mat-icon>
            <span class="text-sm font-medium">{{ item.label }}</span>
          </a>
        }
      </nav>

      <!-- Logout -->
      <div class="px-3 pt-4 border-t border-slate-700">
        <button (click)="logout.emit()"
                class="flex items-center gap-3 px-3 py-2.5 w-full rounded-xl text-slate-400 hover:bg-red-900/30 hover:text-red-400 transition-colors">
          <mat-icon>logout</mat-icon>
          <span class="text-sm font-medium">Sair</span>
        </button>
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  logout = output<void>();

  navItems: NavItem[] = [
    { label: 'Dashboard',      icon: 'dashboard',       route: '/dashboard' },
    { label: 'Transações',     icon: 'receipt_long',    route: '/transactions' },
    { label: 'Cartões',        icon: 'credit_card',     route: '/cards' },
    { label: 'Financiamentos', icon: 'account_balance', route: '/financing' },
    { label: 'Previsões',      icon: 'trending_up',     route: '/forecasts' },
    { label: 'Dicas IA',       icon: 'auto_awesome',    route: '/ai-tips' },
    { label: 'Configurações',  icon: 'settings',        route: '/settings' },
  ];
}
