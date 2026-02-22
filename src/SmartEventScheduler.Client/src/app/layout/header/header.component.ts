import { Component, EventEmitter, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shadow-sm">
      <div class="flex items-center gap-4">
        <button (click)="toggleSidebar.emit()" class="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <svg class="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
          </svg>
        </button>
        <h1 class="text-lg font-semibold text-scheduler-900">SmartEventScheduler</h1>
      </div>
      <div class="flex items-center gap-4">
        <div class="relative" (click)="showDropdown = !showDropdown">
          <button class="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 rounded-lg transition-colors">
            <div class="w-8 h-8 bg-scheduler-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
              {{ userInitial() }}
            </div>
            <span class="text-sm font-medium text-gray-700 hidden sm:block">{{ userName() }}</span>
            <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
            </svg>
          </button>
          @if (showDropdown) {
            <div class="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-panel border border-gray-200 py-1 z-50">
              <button (click)="logout()" class="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors">
                Sign out
              </button>
            </div>
          }
        </div>
      </div>
    </header>
  `
})
export class HeaderComponent {
  @Output() toggleSidebar = new EventEmitter<void>();

  private authService = inject(AuthService);
  private router = inject(Router);
  showDropdown = false;

  userName() {
    return this.authService.currentUser()?.fullName || 'User';
  }

  userInitial() {
    const name = this.authService.currentUser()?.fullName || 'U';
    return name.charAt(0).toUpperCase();
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/auth/login']);
  }
}
