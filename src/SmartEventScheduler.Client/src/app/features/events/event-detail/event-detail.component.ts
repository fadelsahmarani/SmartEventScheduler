import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { EventService, EventDetail } from '../../../core/services/event.service';
import { EventMapComponent } from '../../map/event-map.component';

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, DatePipe, EventMapComponent],
  template: `
    <div class="max-w-3xl mx-auto flex flex-col gap-6">
      <div class="flex items-center gap-4">
        <button (click)="goBack()" class="btn-secondary p-2">&larr;</button>
        <h1 class="text-2xl font-bold text-gray-900">Event Detail</h1>
      </div>

      @if (isLoading()) {
        <div class="flex items-center justify-center h-48 text-sm text-gray-400">Loading event...</div>
      } @else if (!event()) {
        <div class="flex flex-col items-center justify-center h-48 text-sm text-gray-400">Event not found.</div>
      } @else {
        <div class="card">
          <div class="flex items-start justify-between gap-4">
            <div>
              <h2 class="text-xl font-bold text-gray-900">{{ event()!.title }}</h2>
              @if (event()!.description) {
                <p class="mt-2 text-sm text-gray-500 leading-relaxed">{{ event()!.description }}</p>
              }
            </div>
            <span [class]="getSourceBadge(event()!.source)">{{ event()!.source || 'Local' }}</span>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-4">
            <div class="rounded-lg bg-gray-50 p-3">
              <p class="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Start</p>
              <p class="text-sm font-semibold text-gray-700">{{ event()!.startDateTime | date:'medium' }}</p>
            </div>
            <div class="rounded-lg bg-gray-50 p-3">
              <p class="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">End</p>
              <p class="text-sm font-semibold text-gray-700">{{ event()!.endDateTime | date:'medium' }}</p>
            </div>
          </div>

          <div class="mt-4 text-xs text-gray-400">
            Created by {{ event()!.createdByName }} on {{ event()!.createdAt | date:'mediumDate' }}
          </div>

          @if (event()!.meetingLink) {
            <div class="mt-3 flex items-center gap-2">
              <span class="text-xs text-gray-400 font-medium">Meeting link:</span>
              <a [href]="event()!.meetingLink" target="_blank" rel="noopener noreferrer"
                class="text-sm text-scheduler-600 hover:underline truncate">{{ event()!.meetingLink }}</a>
            </div>
          }
        </div>

        @if (event()!.location || event()!.latitude) {
          <div class="card">
            <h3 class="text-sm font-semibold text-gray-700 mb-3">Location</h3>
            @if (event()!.location) {
              <p class="text-sm text-gray-600 mb-4">{{ event()!.location }}</p>
            }
            @if (event()!.latitude && event()!.longitude) {
              <div class="h-56 rounded-xl overflow-hidden border border-gray-200">
                <app-event-map [lat]="event()!.latitude!" [lng]="event()!.longitude!" [editMode]="false" />
              </div>
            }
          </div>
        }

        @if (event()!.invitations.length > 0) {
          <div class="card">
            <h3 class="text-sm font-semibold text-gray-700 mb-3">
              Invitations ({{ event()!.invitations.length }})
            </h3>
            <ul class="divide-y divide-gray-100">
              @for (inv of event()!.invitations; track inv.id) {
                <li class="flex items-center justify-between py-2">
                  <div>
                    <span class="text-sm font-medium text-gray-700">{{ inv.userFullName }}</span>
                    <span class="ml-2 text-xs text-gray-400">{{ inv.userEmail }}</span>
                  </div>
                  <span [class]="getRsvpBadge(inv.rsvpStatus)">{{ inv.rsvpStatus }}</span>
                </li>
              }
            </ul>
          </div>
        }

        <div class="flex gap-3 justify-end">
          <button (click)="deleteEvent()" class="btn-secondary text-red-600 border-red-200 hover:bg-red-50">Delete</button>
          <button (click)="editEvent()" class="btn-primary">Edit</button>
        </div>
      }
    </div>
  `
})
export class EventDetailComponent implements OnInit {
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);
  private readonly _eventService = inject(EventService);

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

  getSourceBadge(source: string): string {
    switch (source) {
      case 'Teams': return 'badge-teams';
      case 'Google': return 'badge-google';
      default: return 'badge-local';
    }
  }

  getRsvpBadge(status: string): string {
    const base = 'inline-block rounded-full px-2 py-0.5 text-xs font-medium';
    switch (status?.toLowerCase()) {
      case 'attending': return `${base} bg-green-100 text-green-700`;
      case 'declined': return `${base} bg-red-100 text-red-700`;
      case 'maybe': return `${base} bg-yellow-100 text-yellow-700`;
      default: return `${base} bg-gray-100 text-gray-600`;
    }
  }

  editEvent(): void {
    this._router.navigate(['/admin/events', this._eventId, 'edit']);
  }

  deleteEvent(): void {
    if (!confirm('Are you sure you want to delete this event?')) return;
    this._eventService.deleteEvent(this._eventId).subscribe(() => {
      this._router.navigate(['/admin/events']);
    });
  }

  goBack(): void {
    this._router.navigate(['/admin/events']);
  }
}
