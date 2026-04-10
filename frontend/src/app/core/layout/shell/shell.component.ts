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
    <div class="flex h-screen overflow-hidden bg-surface-50">
      <!-- Sidebar -->
      <app-sidebar (logout)="onLogout()" />

      <!-- Main content -->
      <main class="flex-1 flex flex-col overflow-hidden">
        <!-- Top bar -->
        <header class="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
          <div></div>
          <div class="flex items-center gap-3">
            @if (authService.currentUser(); as user) {
              <span class="text-sm text-slate-600">{{ user.name }}</span>
              <div class="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-white text-sm font-bold">
                {{ user.name.charAt(0).toUpperCase() }}
              </div>
            }
          </div>
        </header>

        <!-- Page content -->
        <div class="flex-1 overflow-y-auto p-6">
          <router-outlet />
        </div>
      </main>
    </div>
  `,
})
export class ShellComponent {
  constructor(public authService: AuthService) {}

  onLogout() {
    this.authService.logout();
  }
}
