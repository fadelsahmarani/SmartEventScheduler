import { Injectable, inject, signal } from '@angular/core';
import { EventService } from './event.service';
import { InvitationService } from './invitation.service';

@Injectable({ providedIn: 'root' })
export class EventStatsService {
  private readonly eventService = inject(EventService);
  private readonly invitationService = inject(InvitationService);

  readonly totalCount = signal(0);
  readonly upcomingCount = signal(0);
  readonly thisWeekCount = signal(0);
  readonly pendingInvitationsCount = signal(0);

  load() {
    this.eventService.getEvents(1, 1).subscribe({
      next: (r) => this.totalCount.set(r.totalCount),
      error: () => {}
    });

    this.eventService.getUpcomingEvents(100).subscribe({
      next: (events) => this.upcomingCount.set(events.length),
      error: () => {}
    });

    this.invitationService.getMyInvitations().subscribe({
      next: (invitations) => this.pendingInvitationsCount.set(
        invitations.filter(i => i.rsvpStatus === 'Upcoming').length
      ),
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
