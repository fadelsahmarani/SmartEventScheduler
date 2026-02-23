import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { EventStatsService } from '../../core/services/event-stats.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <header class="h-12 bg-white border-b border-gray-100 flex items-center justify-between px-5 flex-shrink-0">
      <a routerLink="/admin" class="flex items-center gap-2 hover:opacity-80 transition-opacity">
        <div class="w-7 h-7 bg-scheduler-600 rounded-lg flex items-center justify-center">
          <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
          </svg>
        </div>
        <span class="text-sm font-semibold text-gray-900">SmartScheduler</span>
      </a>

      <!-- Search bar -->
      <div class="flex-1 max-w-sm mx-4">
        <div class="relative">
          <svg class="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
          <input
            type="search"
            [(ngModel)]="searchQuery"
            (keydown.enter)="onSearch()"
            placeholder="Search events..."
            class="input-field !h-8 text-xs pl-8 w-full" />
        </div>
      </div>

      <div class="flex items-center gap-1">
        <!-- Stats bell -->
        <div class="relative">
          <button (click)="toggleStats()"
            class="relative p-2 rounded-lg text-gray-400 hover:text-scheduler-600 hover:bg-gray-50 transition-colors"
            title="Event stats">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
            </svg>
            @if (stats.pendingInvitationsCount() > 0) {
              <span class="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                {{ stats.pendingInvitationsCount() > 99 ? '99+' : stats.pendingInvitationsCount() }}
              </span>
            }
          </button>
          @if (showStats) {
            <div class="absolute right-0 mt-1 w-72 bg-white rounded-lg shadow-panel border border-gray-100 z-50 animate-scale-in overflow-hidden">
              <div class="px-3.5 py-2.5 bg-scheduler-600 text-white">
                <p class="text-xs font-semibold">Notifications</p>
              </div>
              <div class="divide-y divide-gray-100">
                @if (stats.pendingInvitationsCount() > 0) {
                  <a routerLink="/admin/invitations" (click)="showStats = false"
                    class="flex items-start gap-3 px-3.5 py-3 hover:bg-red-50 transition-colors cursor-pointer">
                    <div class="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg class="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                      </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                      <p class="text-sm text-gray-800">You have <span class="font-bold text-red-500">{{ stats.pendingInvitationsCount() }}</span> pending invitation{{ stats.pendingInvitationsCount() > 1 ? 's' : '' }}</p>
                      <p class="text-[11px] text-gray-400 mt-0.5">Respond now</p>
                    </div>
                  </a>
                }
                <a routerLink="/admin/events" (click)="showStats = false"
                  class="flex items-start gap-3 px-3.5 py-3 hover:bg-gray-50 transition-colors cursor-pointer">
                  <div class="w-8 h-8 rounded-full bg-scheduler-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <svg class="w-4 h-4 text-scheduler-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                    </svg>
                  </div>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm text-gray-800">You have <span class="font-bold text-scheduler-600">{{ stats.totalCount() }}</span> total events in your schedule</p>
                    <p class="text-[11px] text-gray-400 mt-0.5">All events</p>
                  </div>
                </a>
                <a routerLink="/admin/dashboard" (click)="showStats = false"
                  class="flex items-start gap-3 px-3.5 py-3 hover:bg-gray-50 transition-colors cursor-pointer">
                  <div class="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <svg class="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                  </div>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm text-gray-800">You have <span class="font-bold text-emerald-600">{{ stats.upcomingCount() }}</span> upcoming events coming soon</p>
                    <p class="text-[11px] text-gray-400 mt-0.5">Don't miss them</p>
                  </div>
                </a>
                <a routerLink="/admin/dashboard" (click)="showStats = false"
                  class="flex items-start gap-3 px-3.5 py-3 hover:bg-gray-50 transition-colors cursor-pointer">
                  <div class="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <svg class="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
                    </svg>
                  </div>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm text-gray-800">You have <span class="font-bold text-amber-600">{{ stats.thisWeekCount() }}</span> events scheduled this week</p>
                    <p class="text-[11px] text-gray-400 mt-0.5">Stay on track</p>
                  </div>
                </a>
              </div>
            </div>
          }
        </div>

        <!-- User menu -->
        <div class="relative">
          <button (click)="toggleUserMenu()"
            class="flex items-center gap-2 px-2 py-1 hover:bg-gray-50 rounded-lg transition-colors">
            <span class="text-sm text-gray-700">{{ userName() }}</span>
            <svg class="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
            </svg>
          </button>
          @if (showDropdown) {
            <div class="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-panel border border-gray-100 py-1 z-50 animate-scale-in">
              <a routerLink="/admin/invitations" (click)="showDropdown = false"
                class="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                </svg>
                My Invitations
              </a>
              <a routerLink="/admin/events" (click)="showDropdown = false"
                class="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                </svg>
                All Events
              </a>
              <a routerLink="/admin/sync" (click)="showDropdown = false"
                class="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                </svg>
                Sync Connections
              </a>
              <div class="border-t border-gray-100 my-1"></div>
              <button (click)="logout()"
                class="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
                </svg>
                Sign out
              </button>
            </div>
          }
        </div>
      </div>
    </header>
  `,
  host: {
    '(document:click)': 'onDocumentClick($event)'
  }
})
export class HeaderComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  readonly stats = inject(EventStatsService);

  showDropdown = false;
  showStats = false;
  searchQuery = '';

  ngOnInit() {
    this.stats.load();
  }

  userName() {
    return this.authService.currentUser()?.fullName || 'User';
  }

  userInitial() {
    const name = this.authService.currentUser()?.fullName || 'U';
    return name.charAt(0).toUpperCase();
  }

  onSearch() {
    const q = this.searchQuery.trim();
    if (q) {
      this.router.navigate(['/admin/events'], { queryParams: { search: q } });
      this.searchQuery = '';
    }
  }

  toggleStats() {
    this.showStats = !this.showStats;
    if (this.showStats) this.showDropdown = false;
  }

  toggleUserMenu() {
    this.showDropdown = !this.showDropdown;
    if (this.showDropdown) this.showStats = false;
  }

  logout() {
    this.showDropdown = false;
    this.authService.logout();
  }

  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.relative')) {
      this.showDropdown = false;
      this.showStats = false;
    }
  }
}
