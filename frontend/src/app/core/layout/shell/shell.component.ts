import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { AuthService } from '../../auth/auth.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, MatIconModule],
  styles: [`
    :host { display: block; height: 100vh; }
  `],
  template: `
    <div class="flex h-full bg-[#1e1e21] overflow-hidden gap-4 p-4">

      <!-- Sidebar -->
      <app-sidebar (logout)="onLogout()" />

      <!-- Right side: topbar + page -->
      <div class="flex flex-col flex-1 min-w-0 gap-4 overflow-hidden">

        <!-- Topbar pill -->
        <header class="bg-[#2e3137] rounded-full flex items-center justify-between px-5 py-2 h-14 shrink-0">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-full bg-[#fff27a] flex items-center justify-center shrink-0">
              <span class="material-icons text-[#1e1e21] text-lg leading-none">attach_money</span>
            </div>
            <span class="font-bold text-base text-white tracking-tight">ControleFinanceiro</span>
          </div>

          <div class="flex items-center gap-2">
            <!-- Search -->
            <button class="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-colors">
              <span class="material-icons text-white text-[20px]">search</span>
            </button>

            <!-- Bell com badge -->
            <div class="relative">
              <button class="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-colors">
                <span class="material-icons text-white text-[20px]">notifications</span>
              </button>
              <div class="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#fb5d5d] flex items-center justify-center">
                <span class="text-white text-[10px] font-bold leading-none">2</span>
              </div>
            </div>

            <!-- Wallet button -->
            <button class="flex items-center gap-2 h-10 px-4 rounded-full border border-white/10 text-white text-sm font-medium hover:bg-white/5 transition-colors">
              <span class="material-icons text-[18px]">account_balance_wallet</span>
              Wallet
            </button>

            <!-- User avatar -->
            @if (authService.currentUser(); as user) {
              <div class="flex items-center gap-2 border border-white/10 rounded-full pl-2 pr-4 h-10">
                <div class="w-7 h-7 rounded-full bg-[#8b85c1] flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {{ user.name.charAt(0).toUpperCase() }}
                </div>
                <span class="text-sm text-white font-medium">{{ user.name.split(' ')[0] }}</span>
              </div>
            }
          </div>
        </header>

        <!-- Page content fills remaining height -->
        <main class="flex-1 overflow-y-auto min-h-0 pb-4">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class ShellComponent {
  constructor(public authService: AuthService) {}
  onLogout() { this.authService.logout(); }
}
