import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { EventService, EventListItem } from '../../../core/services/event.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmService } from '../../../shared/confirm-dialog/confirm.service';

@Component({
  selector: 'app-event-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, DatePipe],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-xl font-bold text-gray-900">Events</h1>
          <p class="mt-0.5 text-sm text-gray-500">Manage all scheduled events.</p>
        </div>
        <button (click)="router.navigate(['/admin/events/add'])" class="btn-primary">+ New Event</button>
      </div>

      <div class="card !p-3">
        <div class="flex flex-wrap gap-3" [formGroup]="filterForm">
          <input type="search" formControlName="search" placeholder="Search by title or location..."
            class="input-field !h-8 text-xs flex-1 min-w-48" />
          <input type="date" formControlName="dateFrom" class="input-field !h-8 text-xs w-36" />
          <input type="date" formControlName="dateTo" class="input-field !h-8 text-xs w-36" />
          <button (click)="loadEvents()" class="btn-primary text-xs px-3 !py-1">Search</button>
          <button (click)="resetFilters()" class="btn-secondary text-xs px-3 !py-1">Reset</button>
        </div>
      </div>

      <div class="card !p-0 overflow-hidden">
        @if (loading()) {
          <div class="flex items-center justify-center h-48 gap-2">
            <div class="spinner"></div>
          </div>
        } @else if (events().length === 0) {
          <div class="flex flex-col items-center justify-center h-48 gap-2">
            <svg class="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
            </svg>
            <p class="text-sm text-gray-400">No events found</p>
            <p class="text-xs text-gray-300">Try adjusting your search or create a new event.</p>
          </div>
        } @else {
          <table class="w-full">
            <thead class="bg-gray-50/80">
              <tr>
                <th class="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Title</th>
                <th class="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Location</th>
                <th class="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Start</th>
                <th class="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">End</th>
                <th class="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Source</th>
                <th class="px-4 py-2 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (event of events(); track event.id; let even = $even) {
                <tr [class]="'border-t border-gray-50 hover:bg-gray-50/50 transition-colors' + (even ? ' bg-gray-50/30' : '')">
                  <td class="px-4 py-2 text-sm font-medium text-gray-800">{{ event.title }}</td>
                  <td class="px-4 py-2 text-sm text-gray-500">{{ event.location || '—' }}</td>
                  <td class="px-4 py-2 text-sm text-gray-500">{{ event.startDateTime | date:'short' }}</td>
                  <td class="px-4 py-2 text-sm text-gray-500">{{ event.endDateTime | date:'short' }}</td>
                  <td class="px-4 py-2">
                    <span [class]="getSourceBadge(event.source)">{{ event.source }}</span>
                  </td>
                  <td class="px-4 py-2 text-right">
                    <div class="flex justify-end gap-1">
                      <!-- View -->
                      <button (click)="router.navigate(['/admin/events', event.id])"
                        title="View event"
                        class="p-1.5 rounded-md text-gray-400 hover:text-scheduler-600 hover:bg-scheduler-50 transition-colors">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                        </svg>
                      </button>
                      <!-- Edit -->
                      <button (click)="router.navigate(['/admin/events', event.id, 'edit'])"
                        title="Edit event"
                        class="p-1.5 rounded-md text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-colors">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                        </svg>
                      </button>
                      <!-- Delete -->
                      <button (click)="deleteEvent(event.id)"
                        title="Delete event"
                        class="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>

          @if (totalPages() > 1) {
            <div class="flex items-center justify-between px-4 py-2.5 border-t border-gray-100">
              <span class="text-xs text-gray-400">
                Page {{ page() }} of {{ totalPages() }} ({{ totalCount() }} total)
              </span>
              <div class="flex gap-2">
                <button (click)="changePage(page() - 1)" [disabled]="page() <= 1"
                  class="btn-secondary text-xs px-3 !py-1">Previous</button>
                <button (click)="changePage(page() + 1)" [disabled]="page() >= totalPages()"
                  class="btn-secondary text-xs px-3 !py-1">Next</button>
              </div>
            </div>
          }
        }
      </div>
    </div>
  `
})
export class EventListComponent implements OnInit {
  readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly eventService = inject(EventService);
  private readonly notificationService = inject(NotificationService);
  private readonly confirmService = inject(ConfirmService);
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
    // Check for search query param from header search
    const searchParam = this.route.snapshot.queryParamMap.get('search');
    if (searchParam) {
      this.filterForm.patchValue({ search: searchParam });
    }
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

  async deleteEvent(id: number) {
    const confirmed = await this.confirmService.confirm({
      title: 'Delete Event',
      message: 'Are you sure you want to delete this event? This action cannot be undone.',
      confirmText: 'Delete',
      variant: 'danger'
    });
    if (!confirmed) return;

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
