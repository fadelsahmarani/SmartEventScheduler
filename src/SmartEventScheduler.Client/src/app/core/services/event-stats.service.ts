import { Injectable, inject, signal } from '@angular/core';
import { EventService } from './event.service';

@Injectable({ providedIn: 'root' })
export class EventStatsService {
  private readonly eventService = inject(EventService);

  readonly totalCount = signal(0);
  readonly upcomingCount = signal(0);
  readonly thisWeekCount = signal(0);

  load() {
    this.eventService.getEvents(1, 1).subscribe({
      next: (r) => this.totalCount.set(r.totalCount),
      error: () => {}
    });

    this.eventService.getUpcomingEvents(100).subscribe({
      next: (events) => this.upcomingCount.set(events.length),
      error: () => {}
    });

    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);

    const from = startOfWeek.toISOString().slice(0, 10);
    const to = endOfWeek.toISOString().slice(0, 10);

    this.eventService.getEvents(1, 1, undefined, from, to).subscribe({
      next: (r) => this.thisWeekCount.set(r.totalCount),
      error: () => {}
    });
  }
}
