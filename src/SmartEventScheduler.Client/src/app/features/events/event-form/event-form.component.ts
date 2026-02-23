import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { EventService } from '../../../core/services/event.service';
import { UserService, UserSearchResult } from '../../../core/services/user.service';
import { NotificationService } from '../../../core/services/notification.service';
import { EventMapComponent } from '../../map/event-map.component';
import { Subject, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';

@Component({
  selector: 'app-event-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule, EventMapComponent],
  template: `
    <div class="max-w-3xl mx-auto flex flex-col gap-5">
      <div class="flex items-center gap-3">
        <button (click)="goBack()" class="btn-secondary !p-2">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
          </svg>
        </button>
        <div>
          <h1 class="text-xl font-bold text-gray-900">{{ isEditing() ? 'Edit Event' : 'New Event' }}</h1>
          <p class="mt-0.5 text-sm text-gray-500">{{ isEditing() ? 'Update event details.' : 'Fill in the details to create a new event.' }}</p>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{{ errorMessage() }}</div>
      }

      <form [formGroup]="eventForm" (ngSubmit)="onSubmit()" novalidate class="flex flex-col gap-5">
        <div class="card">
          <h2 class="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-4">Event Details</h2>
          <div class="grid grid-cols-1 gap-3">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">
                Title <span class="text-red-400">*</span>
              </label>
              <input type="text" formControlName="title" class="input-field" placeholder="Event title" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea formControlName="description" rows="3" class="input-field !h-auto resize-none" placeholder="Optional description..."></textarea>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                  Start <span class="text-red-400">*</span>
                </label>
                <input type="datetime-local" formControlName="startDateTime" class="input-field" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                  End <span class="text-red-400">*</span>
                </label>
                <input type="datetime-local" formControlName="endDateTime" class="input-field" />
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <h2 class="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-4">Location</h2>
          <div class="grid grid-cols-1 gap-3">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Location name</label>
              <input type="text" formControlName="location" class="input-field" placeholder="Address or room name" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
                <input type="number" formControlName="latitude" step="any" class="input-field" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
                <input type="number" formControlName="longitude" step="any" class="input-field" />
              </div>
            </div>
            <div class="h-56 rounded-xl overflow-hidden border border-gray-200">
              <app-event-map [lat]="mapLat()" [lng]="mapLng()" [editMode]="true"
                (coordinatesChanged)="onMapClick($event)" />
            </div>
            <p class="text-xs text-gray-400">Click on the map to pick a location.</p>
          </div>
        </div>

        <!-- Invite Users -->
        <div class="card">
          <h2 class="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-4">Invite People</h2>

          <!-- Invited users chips -->
          @if (invitedUsers().length > 0) {
            <div class="flex flex-wrap gap-2 mb-3">
              @for (user of invitedUsers(); track user.id) {
                <span class="inline-flex items-center gap-1.5 bg-scheduler-50 text-scheduler-700 rounded-full pl-3 pr-1.5 py-1 text-xs font-medium">
                  {{ user.fullName }}
                  <button type="button" (click)="removeInvitee(user.id)"
                    class="w-4 h-4 rounded-full hover:bg-scheduler-200 flex items-center justify-center transition-colors">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                  </button>
                </span>
              }
            </div>
          }

          <!-- Search input -->
          <div class="relative">
            <input
              type="text"
              [(ngModel)]="userSearchQuery"
              [ngModelOptions]="{ standalone: true }"
              (input)="onUserSearch($event)"
              (focus)="showUserResults = true"
              placeholder="Search users by name or email..."
              class="input-field text-sm" />

            @if (showUserResults && userResults().length > 0) {
              <div class="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-panel z-20 max-h-48 overflow-y-auto">
                @for (user of userResults(); track user.id) {
                  <button type="button" (click)="addInvitee(user)"
                    class="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 transition-colors text-left">
                    <div class="w-7 h-7 rounded-full bg-scheduler-100 flex items-center justify-center flex-shrink-0">
                      <span class="text-xs font-semibold text-scheduler-700">{{ user.fullName.charAt(0) }}</span>
                    </div>
                    <div class="flex-1 min-w-0">
                      <p class="text-sm font-medium text-gray-800 truncate">{{ user.fullName }}</p>
                      <p class="text-xs text-gray-400 truncate">{{ user.email }}</p>
                    </div>
                  </button>
                }
              </div>
            }

            @if (showUserResults && userSearchQuery.length >= 2 && userResults().length === 0 && !searchingUsers()) {
              <div class="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-panel z-20 px-3 py-4 text-center text-xs text-gray-400">
                No users found
              </div>
            }
          </div>
        </div>

        <div class="flex justify-end gap-3">
          <button type="button" (click)="goBack()" class="btn-secondary">Cancel</button>
          <button type="submit" [disabled]="loading()" class="btn-primary flex items-center gap-2">
            @if (loading()) {
              <div class="spinner !w-4 !h-4 !border-white/30 !border-t-white"></div>
            }
            {{ loading() ? 'Saving...' : (isEditing() ? 'Update Event' : 'Create Event') }}
          </button>
        </div>
      </form>
    </div>
  `,
  host: {
    '(document:click)': 'onDocClick($event)'
  }
})
export class EventFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly eventService = inject(EventService);
  private readonly userService = inject(UserService);
  private readonly notificationService = inject(NotificationService);

  readonly loading = signal(false);
  readonly isEditing = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly mapLat = signal(33.8938);
  readonly mapLng = signal(35.5018);

  // Invitation user picker
  readonly invitedUsers = signal<UserSearchResult[]>([]);
  readonly userResults = signal<UserSearchResult[]>([]);
  readonly searchingUsers = signal(false);
  userSearchQuery = '';
  showUserResults = false;
  private searchSubject = new Subject<string>();

  private eventId: number | null = null;

  readonly eventForm = this.fb.group({
    title: ['', Validators.required],
    description: [''],
    location: [''],
    latitude: [null as number | null],
    longitude: [null as number | null],
    startDateTime: ['', Validators.required],
    endDateTime: ['', Validators.required]
  });

  ngOnInit() {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.eventId = +idParam;
      this.isEditing.set(true);
      this.loadEvent(this.eventId);
    }

    this.eventForm.get('latitude')?.valueChanges.subscribe(val => {
      if (val != null) this.mapLat.set(val);
    });
    this.eventForm.get('longitude')?.valueChanges.subscribe(val => {
      if (val != null) this.mapLng.set(val);
    });

    // User search debounce
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(q => {
        if (q.length < 2) return of([]);
        this.searchingUsers.set(true);
        return this.userService.searchUsers(q);
      })
    ).subscribe(results => {
      // Filter out already-invited users
      const invitedIds = new Set(this.invitedUsers().map(u => u.id));
      this.userResults.set(results.filter(u => !invitedIds.has(u.id)));
      this.searchingUsers.set(false);
    });
  }

  private loadEvent(id: number) {
    this.loading.set(true);
    this.eventService.getEventById(id).subscribe({
      next: (event) => {
        this.eventForm.patchValue({
          title: event.title,
          description: event.description || '',
          location: event.location || '',
          latitude: event.latitude || null,
          longitude: event.longitude || null,
          startDateTime: this.toDateTimeLocal(event.startDateTime),
          endDateTime: this.toDateTimeLocal(event.endDateTime)
        });
        if (event.latitude) this.mapLat.set(event.latitude);
        if (event.longitude) this.mapLng.set(event.longitude);
        // Load existing invitations
        if (event.invitations?.length) {
          this.invitedUsers.set(event.invitations.map(inv => ({
            id: inv.userId,
            fullName: inv.userFullName,
            email: inv.userEmail
          })));
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onMapClick(coords: { lat: number; lng: number }) {
    this.mapLat.set(coords.lat);
    this.mapLng.set(coords.lng);
    this.eventForm.patchValue({ latitude: coords.lat, longitude: coords.lng });
  }

  onUserSearch(event: Event) {
    const q = (event.target as HTMLInputElement).value;
    this.searchSubject.next(q);
  }

  addInvitee(user: UserSearchResult) {
    const current = this.invitedUsers();
    if (!current.find(u => u.id === user.id)) {
      this.invitedUsers.set([...current, user]);
    }
    this.userSearchQuery = '';
    this.userResults.set([]);
    this.showUserResults = false;
  }

  removeInvitee(userId: number) {
    this.invitedUsers.update(list => list.filter(u => u.id !== userId));
  }

  onDocClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.relative')) {
      this.showUserResults = false;
    }
  }

  onSubmit() {
    if (this.eventForm.invalid) {
      this.eventForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    const raw = this.eventForm.getRawValue();
    const invitedUserIds = this.invitedUsers().map(u => u.id);
    const payload = {
      title: raw.title!,
      description: raw.description || undefined,
      location: raw.location || undefined,
      latitude: raw.latitude || undefined,
      longitude: raw.longitude || undefined,
      startDateTime: raw.startDateTime!,
      endDateTime: raw.endDateTime!,
      invitedUserIds: invitedUserIds.length > 0 ? invitedUserIds : undefined
    };

    const request$ = this.isEditing()
      ? this.eventService.updateEvent(this.eventId!, { ...payload, id: this.eventId! })
      : this.eventService.createEvent(payload);

    request$.subscribe({
      next: () => {
        this.loading.set(false);
        this.notificationService.success(this.isEditing() ? 'Event updated' : 'Event created');
        this.router.navigate(['/admin/dashboard']);
      },
      error: (err: any) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.error || 'Failed to save event');
      }
    });
  }

  goBack() {
    this.router.navigate(['/admin/dashboard']);
  }

  private toDateTimeLocal(isoString: string): string {
    const d = new Date(isoString);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}
