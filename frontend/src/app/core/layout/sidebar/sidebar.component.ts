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
    <aside class="relative flex h-full min-h-0 w-[80px] shrink-0 self-stretch flex-col items-center bg-[#2e3137] rounded-[20px] px-4 py-8">

      <nav class="flex flex-1 flex-col gap-4 items-center">
        @for (item of navItems; track item.route) {
          <a [routerLink]="item.route"
             routerLinkActive #rla="routerLinkActive"
             [routerLinkActiveOptions]="{ exact: false }"
             [matTooltip]="item.label"
             matTooltipPosition="right"
             [attr.aria-label]="item.label"
             class="relative w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-200 group"
             [class]="rla.isActive
               ? 'rounded-full bg-white/15'
               : 'hover:bg-white/8'">
            <span class="material-icons text-[22px] transition-colors"
                  [class]="rla.isActive ? 'text-white' : 'text-white/40 group-hover:text-white/70'">
              {{ item.icon }}
            </span>
            @if (rla.isActive) {
              <span class="absolute right-[-13px] top-1/2 -translate-y-1/2 w-[3px] h-[32px] bg-white rounded-full"></span>
            }
          </a>
        }
      </nav>

      <!-- Logout -->
      <button (click)="logout.emit()"
              matTooltip="Sair"
              matTooltipPosition="right"
              class="mt-auto w-12 h-12 rounded-xl flex items-center justify-center text-white/30 hover:bg-white/8 hover:text-white/60 transition-all duration-200 group">
        <span class="material-icons text-[22px] group-hover:text-white/60">logout</span>
      </button>
    </aside>
  `,
})
export class SidebarComponent {
  logout = output<void>();

  navItems: NavItem[] = [
    { label: 'Dashboard',      icon: 'dashboard',       route: '/dashboard' },
    { label: 'Cartões',        icon: 'credit_card',     route: '/cards' },
    { label: 'Transações',     icon: 'receipt_long',    route: '/transactions' },
    { label: 'Financiamentos', icon: 'account_balance', route: '/financing' },
    { label: 'Previsões',      icon: 'trending_up',     route: '/forecasts' },
    { label: 'Dicas IA',       icon: 'auto_awesome',    route: '/ai-tips' },
    { label: 'Configurações',  icon: 'settings',        route: '/settings' },
  ];
}
