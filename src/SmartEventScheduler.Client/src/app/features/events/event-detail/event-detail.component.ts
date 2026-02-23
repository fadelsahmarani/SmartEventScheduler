import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { EventService, EventDetail } from '../../../core/services/event.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmService } from '../../../shared/confirm-dialog/confirm.service';
import { EventMapComponent } from '../../map/event-map.component';

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, DatePipe, EventMapComponent],
  template: `
    <div class="max-w-3xl mx-auto flex flex-col gap-5">
      <div class="flex items-center gap-3">
        <button (click)="goBack()" class="btn-secondary !p-2">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
          </svg>
        </button>
        <h1 class="text-xl font-bold text-gray-900">Event Detail</h1>
      </div>

      @if (isLoading()) {
        <div class="flex items-center justify-center h-48 gap-2">
          <div class="spinner"></div>
        </div>
      } @else if (!event()) {
        <div class="flex flex-col items-center justify-center h-48 gap-2">
          <svg class="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          <p class="text-sm text-gray-400">Event not found.</p>
        </div>
      } @else {
        <div class="card">
          <div class="flex items-start justify-between gap-4">
            <div class="flex-1 min-w-0">
              <h2 class="text-lg font-bold text-gray-900">{{ event()!.title }}</h2>
              @if (event()!.description) {
                <p class="mt-2 text-sm text-gray-500 leading-relaxed">{{ event()!.description }}</p>
              }
            </div>
            <span [class]="getSourceBadge(event()!.source)">{{ event()!.source || 'Local' }}</span>
          </div>

          <div class="mt-5 flex flex-col gap-3">
            <div class="flex items-center gap-2.5 text-sm">
              <svg class="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
              <span class="text-gray-500">{{ event()!.startDateTime | date:'medium' }}</span>
              <span class="text-gray-300">—</span>
              <span class="text-gray-500">{{ event()!.endDateTime | date:'medium' }}</span>
            </div>
            @if (event()!.location) {
              <div class="flex items-center gap-2.5 text-sm">
                <svg class="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                </svg>
                <span class="text-gray-500">{{ event()!.location }}</span>
              </div>
            }
            @if (event()!.meetingLink) {
              <div class="flex items-center gap-2.5 text-sm">
                <svg class="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/>
                </svg>
                <a [href]="event()!.meetingLink" target="_blank" rel="noopener noreferrer"
                  class="text-scheduler-600 hover:underline truncate">{{ event()!.meetingLink }}</a>
              </div>
            }
          </div>

          <div class="mt-4 pt-4 border-t border-gray-100 text-xs text-gray-400">
            Created by {{ event()!.createdByName }} on {{ event()!.createdAt | date:'mediumDate' }}
          </div>
        </div>

        @if (event()!.invitations && event()!.invitations.length > 0) {
          <div class="card">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
              Invitations ({{ event()!.invitations.length }})
            </h3>
            <div class="divide-y divide-gray-100">
              @for (inv of event()!.invitations; track inv.id) {
                <div class="flex items-center justify-between py-2.5">
                  <div class="flex items-center gap-2.5">
                    <div class="w-7 h-7 rounded-full bg-scheduler-100 flex items-center justify-center flex-shrink-0">
                      <span class="text-xs font-semibold text-scheduler-700">{{ inv.userFullName.charAt(0) }}</span>
                    </div>
                    <div>
                      <span class="text-sm font-medium text-gray-700">{{ inv.userFullName }}</span>
                      <span class="ml-2 text-xs text-gray-400">{{ inv.userEmail }}</span>
                    </div>
                  </div>
                  <span [class]="getRsvpBadge(inv.rsvpStatus)">{{ inv.rsvpStatus }}</span>
                </div>
              }
            </div>
          </div>
        }

        @if (event()!.latitude && event()!.longitude) {
          <div class="card">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">Map</h3>
            <div class="h-56 rounded-xl overflow-hidden border border-gray-200">
              <app-event-map [lat]="event()!.latitude!" [lng]="event()!.longitude!" [editMode]="false" />
            </div>
          </div>
        }

        <div class="flex gap-3 justify-end">
          <button (click)="deleteEvent()" class="btn-secondary text-red-600 border-red-200 hover:bg-red-50 flex items-center gap-1.5">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
            Delete
          </button>
          <button (click)="editEvent()" class="btn-primary flex items-center gap-1.5">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
            </svg>
            Edit
          </button>
        </div>
      }
    </div>
  `
})
export class EventDetailComponent implements OnInit {
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);
  private readonly _eventService = inject(EventService);
  private readonly _notificationService = inject(NotificationService);
  private readonly _confirmService = inject(ConfirmService);

  readonly isLoading = signal(false);
  readonly event = signal<EventDetail | null>(null);

  private _eventId!: number;

  ngOnInit(): void {
    this._eventId = +this._route.snapshot.paramMap.get('id')!;
    this.loadEvent();
  }

  private loadEvent(): void {
    this.isLoading.set(true);
    this._eventService.getEventById(this._eventId).subscribe({
      next: (event) => {
        this.event.set(event);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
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

  getSourceBadge(source: string): string {
    switch (source) {
      case 'Teams': return 'badge-teams';
      case 'Google': return 'badge-google';
      default: return 'badge-local';
    }
  }

  editEvent(): void {
    this._router.navigate(['/admin/events', this._eventId, 'edit']);
  }

  async deleteEvent(): Promise<void> {
    const confirmed = await this._confirmService.confirm({
      title: 'Delete Event',
      message: 'Are you sure you want to delete this event? This action cannot be undone.',
      confirmText: 'Delete',
      variant: 'danger'
    });
    if (!confirmed) return;

    this._eventService.deleteEvent(this._eventId).subscribe({
      next: () => {
        this._notificationService.success('Event deleted');
        this._router.navigate(['/admin/dashboard']);
      },
      error: () => this._notificationService.error('Failed to delete event')
    });
  }

  goBack(): void {
    this._router.navigate(['/admin/dashboard']);
  }
}
