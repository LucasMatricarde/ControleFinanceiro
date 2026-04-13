import { Component, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatTooltipModule } from '@angular/material/tooltip';

interface NavItem {
  label: string;
  icon: string;
  route: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, MatTooltipModule],
  styles: [`:host { display: flex; flex-direction: column; }`],
  template: `
    <aside class="relative flex flex-col items-center bg-[#2e3137] rounded-3xl py-6 w-[72px] shrink-0">

      <nav class="flex flex-col gap-1 items-center flex-1">
        @for (item of navItems; track item.route) {
          <a [routerLink]="item.route"
             routerLinkActive #rla="routerLinkActive"
             [routerLinkActiveOptions]="{ exact: false }"
             [matTooltip]="item.label"
             matTooltipPosition="right"
             [attr.aria-label]="item.label"
             class="relative w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-200 group"
             [class]="rla.isActive
               ? 'bg-white/15'
               : 'hover:bg-white/8'">
            <span class="material-icons text-[22px] transition-colors"
                  [class]="rla.isActive ? 'text-white' : 'text-white/40 group-hover:text-white/70'">
              {{ item.icon }}
            </span>
            @if (rla.isActive) {
              <span class="absolute right-[-13px] top-1/2 -translate-y-1/2 w-[3px] h-7 bg-white rounded-full"></span>
            }
          </a>
        }
      </nav>

      <!-- Logout -->
      <button (click)="logout.emit()"
              matTooltip="Sair"
              matTooltipPosition="right"
              class="w-12 h-12 rounded-xl flex items-center justify-center text-white/30 hover:bg-white/8 hover:text-white/60 transition-all duration-200 group">
        <span class="material-icons text-[22px] group-hover:text-white/60">logout</span>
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
