import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { EventService, EventListItem, PagedResult } from '../../../core/services/event.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-event-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, DatePipe],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Events</h1>
          <p class="mt-1 text-sm text-gray-500">Manage all scheduled events.</p>
        </div>
        <button (click)="router.navigate(['/admin/events/add'])" class="btn-primary">+ Add Event</button>
      </div>

      <div class="card">
        <div class="flex flex-wrap gap-3" [formGroup]="filterForm">
          <input type="search" formControlName="search" placeholder="Search by title or location..."
            class="input-field flex-1 min-w-48" />
          <input type="date" formControlName="dateFrom" class="input-field w-40" />
          <input type="date" formControlName="dateTo" class="input-field w-40" />
          <button (click)="loadEvents()" class="btn-primary text-sm">Search</button>
          <button (click)="resetFilters()" class="btn-secondary text-sm">Reset</button>
        </div>
      </div>

      <div class="card p-0 overflow-hidden">
        @if (loading()) {
          <div class="flex items-center justify-center h-48 text-sm text-gray-400">Loading events...</div>
        } @else if (events().length === 0) {
          <div class="flex flex-col items-center justify-center h-48 text-sm text-gray-400">
            No events found.
          </div>
        } @else {
          <table class="w-full text-sm">
            <thead class="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
              <tr>
                <th class="px-4 py-3 text-left">Title</th>
                <th class="px-4 py-3 text-left">Location</th>
                <th class="px-4 py-3 text-left">Start</th>
                <th class="px-4 py-3 text-left">End</th>
                <th class="px-4 py-3 text-left">Source</th>
                <th class="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              @for (event of events(); track event.id) {
                <tr class="hover:bg-gray-50 transition-colors">
                  <td class="px-4 py-3 font-medium text-gray-800">{{ event.title }}</td>
                  <td class="px-4 py-3 text-gray-500">{{ event.location || '—' }}</td>
                  <td class="px-4 py-3 text-gray-500">{{ event.startDateTime | date:'short' }}</td>
                  <td class="px-4 py-3 text-gray-500">{{ event.endDateTime | date:'short' }}</td>
                  <td class="px-4 py-3">
                    <span [class]="getSourceBadge(event.source)">{{ event.source }}</span>
                  </td>
                  <td class="px-4 py-3 text-right">
                    <div class="flex justify-end gap-2">
                      <button (click)="router.navigate(['/admin/events', event.id])"
                        class="text-xs text-scheduler-600 hover:underline">View</button>
                      <button (click)="router.navigate(['/admin/events', event.id, 'edit'])"
                        class="text-xs text-amber-600 hover:underline">Edit</button>
                      <button (click)="deleteEvent(event.id)"
                        class="text-xs text-red-600 hover:underline">Delete</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>

          <div class="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <span class="text-xs text-gray-500">
              Page {{ page() }} of {{ totalPages() }} ({{ totalCount() }} total)
            </span>
            <div class="flex gap-2">
              <button (click)="changePage(page() - 1)" [disabled]="page() <= 1"
                class="btn-secondary text-xs px-3 py-1">Previous</button>
              <button (click)="changePage(page() + 1)" [disabled]="page() >= totalPages()"
                class="btn-secondary text-xs px-3 py-1">Next</button>
            </div>
          </div>
        }
      </div>
    </div>
  `
})
export class EventListComponent implements OnInit {
  readonly router = inject(Router);
  private readonly eventService = inject(EventService);
  private readonly notificationService = inject(NotificationService);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(false);
  readonly events = signal<EventListItem[]>([]);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);

  readonly filterForm = this.fb.group({
    search: [''],
    dateFrom: [''],
    dateTo: ['']
  });

  ngOnInit() {
    this.loadEvents();
  }

  loadEvents() {
    this.loading.set(true);
    const { search, dateFrom, dateTo } = this.filterForm.getRawValue();
    this.eventService.getEvents(this.page(), 10, search || undefined, dateFrom || undefined, dateTo || undefined).subscribe({
      next: (result) => {
        this.events.set(result.items);
        this.totalPages.set(result.totalPages);
        this.totalCount.set(result.totalCount);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notificationService.error('Failed to load events');
      }
    });
  }

  changePage(newPage: number) {
    this.page.set(newPage);
    this.loadEvents();
  }

  deleteEvent(id: number) {
    if (!confirm('Are you sure you want to delete this event?')) return;
    this.eventService.deleteEvent(id).subscribe({
      next: () => {
        this.notificationService.success('Event deleted');
        this.loadEvents();
      },
      error: () => this.notificationService.error('Failed to delete event')
    });
  }

  resetFilters() {
    this.filterForm.reset({ search: '', dateFrom: '', dateTo: '' });
    this.page.set(1);
    this.loadEvents();
  }

  getSourceBadge(source: string): string {
    switch (source) {
      case 'Teams': return 'badge-teams';
      case 'Google': return 'badge-google';
      default: return 'badge-local';
    }
  }
}
