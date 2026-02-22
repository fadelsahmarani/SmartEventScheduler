import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <aside
      class="flex flex-col h-full bg-sidebar text-white transition-all duration-300 ease-in-out flex-shrink-0"
      [class.w-64]="!collapsed"
      [class.w-16]="collapsed"
    >
      <!-- Logo / Brand -->
      <div class="flex items-center h-16 px-4 border-b border-sidebar-border flex-shrink-0">
        <div class="flex items-center gap-3 overflow-hidden">
          <!-- Calendar icon -->
          <div class="flex-shrink-0 w-8 h-8 rounded-lg bg-scheduler-600 flex items-center justify-center">
            <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <span
            class="font-semibold text-sm whitespace-nowrap transition-all duration-300"
            [class.opacity-0]="collapsed"
            [class.w-0]="collapsed"
            [class.overflow-hidden]="collapsed"
          >
            SmartScheduler
          </span>
        </div>
      </div>

      <!-- Navigation -->
      <nav class="flex-1 px-2 py-4 space-y-1 overflow-y-auto overflow-x-hidden">
        <a
          *ngFor="let item of navItems"
          [routerLink]="item.route"
          routerLinkActive="bg-sidebar-active text-white"
          [routerLinkActiveOptions]="{ exact: false }"
          class="group flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-sidebar-hover hover:text-white transition-colors duration-150"
          [title]="collapsed ? item.label : ''"
        >
          <!-- Icon -->
          <span class="flex-shrink-0 w-5 h-5 flex items-center justify-center" [innerHTML]="item.icon"></span>

          <!-- Label -->
          <span
            class="text-sm font-medium whitespace-nowrap transition-all duration-300"
            [class.opacity-0]="collapsed"
            [class.w-0]="collapsed"
            [class.overflow-hidden]="collapsed"
          >
            {{ item.label }}
          </span>
        </a>
      </nav>

      <!-- Toggle button at the bottom -->
      <div class="flex-shrink-0 border-t border-sidebar-border p-2">
        <button
          (click)="toggle.emit()"
          class="w-full flex items-center justify-center p-2 rounded-lg text-slate-400 hover:bg-sidebar-hover hover:text-white transition-colors duration-150"
          [title]="collapsed ? 'Expand sidebar' : 'Collapse sidebar'"
          aria-label="Toggle sidebar"
          type="button"
        >
          <svg
            class="w-5 h-5 transition-transform duration-300"
            [class.rotate-180]="collapsed"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
      </div>
    </aside>
  `,
  styles: [`
    :host {
      display: flex;
      height: 100%;
    }
  `]
})
export class SidebarComponent {
  @Input() collapsed = false;
  @Output() toggle = new EventEmitter<void>();

  readonly navItems: NavItem[] = [
    {
      label: 'Dashboard',
      route: '/admin/dashboard',
      icon: `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
               <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                 d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
             </svg>`
    },
    {
      label: 'Events',
      route: '/admin/events',
      icon: `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
               <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                 d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
             </svg>`
    },
    {
      label: 'Sync',
      route: '/admin/sync',
      icon: `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
               <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                 d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
             </svg>`
    }
  ];
}
