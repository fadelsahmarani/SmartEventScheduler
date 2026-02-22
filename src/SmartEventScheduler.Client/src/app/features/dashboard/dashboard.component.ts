import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UpcomingListComponent } from '../events/upcoming-list/upcoming-list.component';
import { CalendarViewComponent } from '../calendar/calendar-view.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, UpcomingListComponent, CalendarViewComponent],
  template: `
    <div class="h-full flex flex-col">
      <!-- Page header -->
      <div class="mb-6">
        <h1 class="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p class="mt-1 text-sm text-gray-500">Welcome back. Here's what's coming up.</p>
      </div>

      <!-- Main grid: sidebar (3 cols) + calendar (9 cols) -->
      <div class="flex-1 grid grid-cols-12 gap-6 min-h-0">
        <!-- Upcoming events sidebar -->
        <aside class="col-span-12 lg:col-span-3 flex flex-col min-h-0">
          <div class="flex-1 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div class="px-4 py-3 border-b border-gray-100">
              <h2 class="text-sm font-semibold text-gray-700">Upcoming Events</h2>
            </div>
            <div class="overflow-y-auto h-full p-4">
              <app-upcoming-list />
            </div>
          </div>
        </aside>

        <!-- Calendar view -->
        <main class="col-span-12 lg:col-span-9 flex flex-col min-h-0">
          <div class="flex-1 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div class="px-4 py-3 border-b border-gray-100">
              <h2 class="text-sm font-semibold text-gray-700">Calendar</h2>
            </div>
            <div class="p-4 h-full">
              <app-calendar-view />
            </div>
          </div>
        </main>
      </div>
    </div>
  `,
  styles: []
})
export class DashboardComponent {}
