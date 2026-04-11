import { Component, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

interface NavItem {
  label: string;
  icon: string;
  route: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, MatIconModule, MatTooltipModule],
  template: `
    <aside class="relative flex flex-col items-center bg-[#2e3137] rounded-3xl py-8 w-[72px] shrink-0 h-full">

      <!-- Nav icons -->
      <nav class="flex flex-col gap-2 items-center flex-1">
        @for (item of navItems; track item.route) {
          <a [routerLink]="item.route"
             routerLinkActive #rla="routerLinkActive"
             [routerLinkActiveOptions]="{ exact: false }"
             [matTooltip]="item.label"
             matTooltipPosition="right"
             class="relative w-12 h-12 rounded-xl flex items-center justify-center transition-colors"
             [class]="rla.isActive
               ? 'bg-white/15 text-white'
               : 'text-white/50 hover:bg-white/8 hover:text-white/80'">
            <mat-icon class="text-[22px]">{{ item.icon }}</mat-icon>
            <!-- Active indicator bar -->
            @if (rla.isActive) {
              <span class="absolute right-[-12px] top-1/2 -translate-y-1/2 w-[3px] h-8 bg-white rounded-full"></span>
            }
          </a>
        }
      </nav>

      <!-- Logout -->
      <button (click)="logout.emit()"
              matTooltip="Sair"
              matTooltipPosition="right"
              class="w-12 h-12 rounded-xl flex items-center justify-center text-white/40 hover:bg-white/8 hover:text-white/70 transition-colors">
        <mat-icon class="text-[22px]">logout</mat-icon>
      </button>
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
