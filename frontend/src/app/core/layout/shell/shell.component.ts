import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { AuthService } from '../../auth/auth.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, MatIconModule],
  template: `
    <div class="flex h-screen bg-[#1e1e21] overflow-hidden p-4 gap-4">

      <!-- Sidebar icon-only -->
      <app-sidebar (logout)="onLogout()" />

      <!-- Main column: topbar + content -->
      <div class="flex flex-col flex-1 min-w-0 gap-4">

        <!-- Topbar -->
        <header class="bg-[#2e3137] rounded-full flex items-center justify-between px-4 py-2 shrink-0">
          <!-- Logo -->
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-[#fff27a] flex items-center justify-center shrink-0">
              <mat-icon class="text-[#1e1e21] text-lg">attach_money</mat-icon>
            </div>
            <span class="font-bold text-lg text-white">ControleFinanceiro</span>
          </div>

          <!-- Actions -->
          <div class="flex items-center gap-3">
            <!-- Search -->
            <button class="w-11 h-11 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-colors">
              <mat-icon class="text-white text-[20px]">search</mat-icon>
            </button>

            <!-- Bell -->
            <button class="relative w-11 h-11 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-colors">
              <mat-icon class="text-white text-[20px]">notifications</mat-icon>
            </button>

            <!-- User -->
            @if (authService.currentUser(); as user) {
              <div class="flex items-center gap-2 border border-white/10 rounded-full px-3 h-11">
                <div class="w-7 h-7 rounded-full bg-[#8b85c1] flex items-center justify-center text-white text-sm font-bold shrink-0">
                  {{ user.name.charAt(0).toUpperCase() }}
                </div>
                <span class="text-sm text-white font-medium">{{ user.name.split(' ')[0] }}</span>
              </div>
            }
          </div>
        </header>

        <!-- Page content -->
        <main class="flex-1 overflow-y-auto min-h-0">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class ShellComponent {
  constructor(public authService: AuthService) {}

  onLogout() {
    this.authService.logout();
  }
}
