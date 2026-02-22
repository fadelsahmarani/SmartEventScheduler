import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { EventService, UpcomingEvent } from '../../../core/services/event.service';

@Component({
  selector: 'app-upcoming-list',
  standalone: true,
  imports: [CommonModule, DatePipe],
  template: `
    <div class="flex flex-col gap-3">
      <h2 class="text-lg font-semibold text-gray-900">Upcoming Events</h2>
      @if (loading()) {
        <div class="text-center py-8 text-sm text-gray-400">Loading...</div>
      } @else if (events().length === 0) {
        <div class="text-center py-8 text-sm text-gray-400">No upcoming events.</div>
      } @else {
        @for (event of events(); track event.id) {
          <div (click)="router.navigate(['/admin/events', event.id])"
            class="card p-3 cursor-pointer hover:border-scheduler-200 transition-colors">
            <div class="flex items-start gap-3">
              <div class="w-1 min-h-[2rem] rounded-full flex-shrink-0"
                [class]="event.source === 'Teams' ? 'bg-purple-400' : event.source === 'Google' ? 'bg-red-400' : 'bg-scheduler-400'"></div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-semibold text-gray-800 truncate">{{ event.title }}</p>
                <p class="mt-0.5 text-xs text-gray-500">{{ event.startDateTime | date:'MMM d, h:mm a' }}</p>
                @if (event.location) {
                  <p class="mt-0.5 text-xs text-gray-400 truncate">{{ event.location }}</p>
                }
              </div>
            </div>
          </div>
        }
      }
    </div>
  `
})
export class UpcomingListComponent implements OnInit {
  readonly router = inject(Router);
  private readonly eventService = inject(EventService);

  readonly loading = signal(false);
  readonly events = signal<UpcomingEvent[]>([]);

  ngOnInit() {
    this.loading.set(true);
    this.eventService.getUpcomingEvents().subscribe({
      next: (events) => {
        this.events.set(events);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }
}
