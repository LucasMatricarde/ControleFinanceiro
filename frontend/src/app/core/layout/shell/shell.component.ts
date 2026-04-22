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
    <div class="h-full bg-[#f0f0f0] p-3 overflow-hidden">
    <div class="mx-auto flex h-full w-full max-w-[1920px] flex-col bg-[#1e1e21] rounded-[30px] overflow-hidden gap-6 p-4">

      <!-- Topbar pill — full width -->
      <header class="bg-[#2e3137] rounded-full flex items-center justify-between px-4 py-3 shrink-0">
        <div class="flex items-center gap-2">
          <div class="w-12 h-12 rounded-full bg-[#fff27a] flex items-center justify-center shrink-0">
            <span class="material-icons text-[#1e1e21] text-xl leading-none">attach_money</span>
          </div>
          <span class="font-bold text-xl text-white tracking-tight">Controle Financeiro</span>
        </div>

        <div class="flex items-center gap-4">
          <!-- Search -->
          <button class="w-12 h-12 rounded-full border border-white/11 flex items-center justify-center hover:bg-white/5 transition-colors">
            <span class="material-icons text-white text-[20px]">search</span>
          </button>

          <!-- Bell com badge -->
          <div class="relative">
            <button class="w-12 h-12 rounded-full border border-white/11 flex items-center justify-center hover:bg-white/5 transition-colors">
              <span class="material-icons text-white text-[20px]">notifications</span>
            </button>
            <div class="absolute top-0 right-0 w-4 h-4 rounded-full bg-[#fb5d5d] flex items-center justify-center">
              <span class="text-white text-[10px] font-bold leading-none">2</span>
            </div>
          </div>

          <!-- Wallet button -->
          <button class="flex items-center gap-2 h-12 px-4 rounded-full border border-white/11 text-white text-sm font-medium hover:bg-white/5 transition-colors">
            <span class="material-icons text-[20px]">account_balance_wallet</span>
            Wallet
          </button>

          <!-- User avatar -->
          @if (authService.currentUser(); as user) {
            <div class="w-12 h-12 rounded-full bg-[#8b85c1] flex items-center justify-center text-white text-sm font-bold shrink-0">
              {{ user.name.charAt(0).toUpperCase() }}
            </div>
          }
        </div>
      </header>

      <!-- Body: sidebar + page content -->
      <div class="flex flex-1 min-h-0 gap-6 overflow-hidden">
        <app-sidebar class="h-full self-stretch" (logout)="onLogout()" />
        <main class="flex-1 overflow-auto min-h-0">
          <router-outlet />
        </main>
      </div>
    </div>
    </div>
  `,
})
export class ShellComponent {
  constructor(public authService: AuthService) {}
  onLogout() { this.authService.logout(); }
}
