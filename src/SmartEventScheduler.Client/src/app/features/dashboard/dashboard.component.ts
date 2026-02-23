import { Component, inject, signal, OnInit, ViewChild } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { EventService, UpcomingEvent } from '../../core/services/event.service';
import { NotificationService } from '../../core/services/notification.service';
import { EventStatsService } from '../../core/services/event-stats.service';
import { ConfirmService } from '../../shared/confirm-dialog/confirm.service';
import { CalendarViewComponent } from '../calendar/calendar-view.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, DatePipe, CalendarViewComponent],
  template: `
    <div class="flex flex-col gap-5">
      <!-- Header row -->
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-xl font-bold text-gray-900">Dashboard</h1>
          <p class="mt-0.5 text-sm text-gray-500">Manage your events and schedule.</p>
        </div>
        <button (click)="router.navigate(['/admin/events/add'])" class="btn-primary">+ New Event</button>
      </div>

      <!-- Upcoming events cards -->
      @if (upcoming().length > 0) {
        <div>
          <h2 class="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">Upcoming Events</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            @for (event of upcoming(); track event.id) {
              <div (click)="router.navigate(['/admin/events', event.id])"
                class="card !p-3 cursor-pointer hover:shadow-card-hover transition-shadow">
                <div class="flex items-start gap-3">
                  <div class="w-1 min-h-[2.5rem] rounded-full flex-shrink-0"
                    [class]="event.source === 'Teams' ? 'bg-purple-400' : event.source === 'Google' ? 'bg-red-400' : 'bg-scheduler-400'"></div>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-semibold text-gray-800 truncate">{{ event.title }}</p>
                    <p class="mt-1 text-xs text-gray-500">{{ event.startDateTime | date:'MMM d, h:mm a' }}</p>
                    @if (event.location) {
                      <p class="mt-0.5 text-xs text-gray-400 truncate">{{ event.location }}</p>
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- Calendar -->
      <div class="card !p-4">
        <app-calendar-view />
      </div>
    </div>
  `
})
export class DashboardComponent implements OnInit {
  @ViewChild(CalendarViewComponent) calendarView!: CalendarViewComponent;

  readonly router = inject(Router);
  private readonly eventService = inject(EventService);
  private readonly notificationService = inject(NotificationService);
  private readonly statsService = inject(EventStatsService);
  private readonly confirmService = inject(ConfirmService);

  readonly upcoming = signal<UpcomingEvent[]>([]);

  ngOnInit() {
    this.loadUpcoming();
  }

  loadUpcoming() {
    this.eventService.getUpcomingEvents(4).subscribe({
      next: (events) => this.upcoming.set(events),
      error: () => {}
    });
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
        this.loadUpcoming();
        this.statsService.load();
        this.calendarView?.loadCalendarEvents();
      },
      error: () => this.notificationService.error('Failed to delete event')
    });
  }
}
