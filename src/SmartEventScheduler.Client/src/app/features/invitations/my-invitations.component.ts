import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { InvitationService, MyInvitation, RSVPStatus } from '../../core/services/invitation.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-my-invitations',
  standalone: true,
  imports: [CommonModule, RouterModule, DatePipe],
  template: `
    <div class="flex flex-col gap-5">
      <div>
        <h1 class="text-xl font-bold text-gray-900">My Invitations</h1>
        <p class="mt-0.5 text-sm text-gray-500">Events you've been invited to. Respond to let the organizer know.</p>
      </div>

      @if (loading()) {
        <div class="flex items-center justify-center h-48">
          <div class="spinner"></div>
        </div>
      } @else if (invitations().length === 0) {
        <div class="card flex flex-col items-center justify-center py-16 gap-3">
          <svg class="w-10 h-10 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
          </svg>
          <p class="text-sm text-gray-400">No invitations yet</p>
          <p class="text-xs text-gray-300">When someone invites you to an event, it will appear here.</p>
        </div>
      } @else {
        <div class="flex flex-col gap-3">
          @for (inv of invitations(); track inv.id) {
            <div class="card !p-4">
              <div class="flex items-start gap-4">
                <!-- Left: status indicator -->
                <div class="w-2 rounded-full self-stretch flex-shrink-0"
                  [class.bg-gray-300]="inv.rsvpStatus === 'Upcoming'"
                  [class.bg-green-500]="inv.rsvpStatus === 'Attending'"
                  [class.bg-amber-500]="inv.rsvpStatus === 'Maybe'"
                  [class.bg-red-400]="inv.rsvpStatus === 'Declined'">
                </div>

                <!-- Middle: info -->
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2">
                    <a [routerLink]="['/admin/events', inv.eventId]"
                      class="text-sm font-semibold text-gray-900 hover:text-scheduler-600 transition-colors truncate">
                      {{ inv.eventTitle }}
                    </a>
                    <span [class]="getRsvpBadge(inv.rsvpStatus)">{{ inv.rsvpStatus }}</span>
                  </div>
                  <div class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                    <span class="flex items-center gap-1">
                      <svg class="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                      </svg>
                      {{ inv.eventStartDateTime | date:'MMM d, y h:mm a' }}
                    </span>
                    @if (inv.eventLocation) {
                      <span class="flex items-center gap-1">
                        <svg class="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                        </svg>
                        {{ inv.eventLocation }}
                      </span>
                    }
                    <span class="flex items-center gap-1">
                      <svg class="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
                      </svg>
                      Invited by {{ inv.invitedByName }}
                    </span>
                  </div>
                </div>

                <!-- Right: RSVP buttons -->
                <div class="flex gap-1.5 flex-shrink-0">
                  <button (click)="respond(inv, 'Attending')" title="Attending"
                    [class]="inv.rsvpStatus === 'Attending'
                      ? 'p-2 rounded-lg bg-green-100 text-green-700'
                      : 'p-2 rounded-lg text-gray-400 hover:bg-green-50 hover:text-green-600 transition-colors'">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                    </svg>
                  </button>
                  <button (click)="respond(inv, 'Maybe')" title="Maybe"
                    [class]="inv.rsvpStatus === 'Maybe'
                      ? 'p-2 rounded-lg bg-amber-100 text-amber-700'
                      : 'p-2 rounded-lg text-gray-400 hover:bg-amber-50 hover:text-amber-600 transition-colors'">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                  </button>
                  <button (click)="respond(inv, 'Declined')" title="Decline"
                    [class]="inv.rsvpStatus === 'Declined'
                      ? 'p-2 rounded-lg bg-red-100 text-red-700'
                      : 'p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors'">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class MyInvitationsComponent implements OnInit {
  private readonly invitationService = inject(InvitationService);
  private readonly notificationService = inject(NotificationService);

  readonly loading = signal(false);
  readonly invitations = signal<MyInvitation[]>([]);

  ngOnInit() {
    this.loadInvitations();
  }

  loadInvitations() {
    this.loading.set(true);
    this.invitationService.getMyInvitations().subscribe({
      next: (data) => {
        this.invitations.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notificationService.error('Failed to load invitations');
      }
    });
  }

  respond(inv: MyInvitation, status: RSVPStatus) {
    if (inv.rsvpStatus === status) return;
    this.invitationService.respondToInvitation(inv.id, status).subscribe({
      next: () => {
        this.invitations.update(list =>
          list.map(i => i.id === inv.id ? { ...i, rsvpStatus: status } : i)
        );
        this.notificationService.success(`Marked as ${status.toLowerCase()}`);
      },
      error: () => this.notificationService.error('Failed to update RSVP')
    });
  }

  getRsvpBadge(status: string): string {
    const base = 'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium';
    switch (status) {
      case 'Attending': return `${base} bg-green-100 text-green-700`;
      case 'Maybe': return `${base} bg-amber-100 text-amber-700`;
      case 'Declined': return `${base} bg-red-100 text-red-700`;
      default: return `${base} bg-gray-100 text-gray-600`;
    }
  }
}
