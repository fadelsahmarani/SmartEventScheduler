import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { EventService } from '../../../core/services/event.service';
import { NotificationService } from '../../../core/services/notification.service';
import { EventMapComponent } from '../../map/event-map.component';

@Component({
  selector: 'app-event-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, EventMapComponent],
  template: `
    <div class="max-w-3xl mx-auto flex flex-col gap-6">
      <div class="flex items-center gap-4">
        <button (click)="goBack()" class="btn-secondary p-2">&larr;</button>
        <div>
          <h1 class="text-2xl font-bold text-gray-900">{{ isEditing() ? 'Edit Event' : 'New Event' }}</h1>
          <p class="mt-0.5 text-sm text-gray-500">{{ isEditing() ? 'Update event details.' : 'Fill in the details to create a new event.' }}</p>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{{ errorMessage() }}</div>
      }

      <form [formGroup]="eventForm" (ngSubmit)="onSubmit()" novalidate class="flex flex-col gap-6">
        <div class="card">
          <h2 class="text-sm font-semibold text-gray-700 mb-4">Event Details</h2>
          <div class="grid grid-cols-1 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Title *</label>
              <input type="text" formControlName="title" class="input-field" placeholder="Event title" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea formControlName="description" rows="3" class="input-field resize-none" placeholder="Optional description..."></textarea>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Start *</label>
                <input type="datetime-local" formControlName="startDateTime" class="input-field" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">End *</label>
                <input type="datetime-local" formControlName="endDateTime" class="input-field" />
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <h2 class="text-sm font-semibold text-gray-700 mb-4">Location</h2>
          <div class="grid grid-cols-1 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Location name</label>
              <input type="text" formControlName="location" class="input-field" placeholder="Address or room name" />
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
                <input type="number" formControlName="latitude" step="any" class="input-field" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
                <input type="number" formControlName="longitude" step="any" class="input-field" />
              </div>
            </div>
            <div class="h-64 rounded-xl overflow-hidden border border-gray-200">
              <app-event-map [lat]="mapLat()" [lng]="mapLng()" [editMode]="true"
                (coordinatesChanged)="onMapClick($event)" />
            </div>
            <p class="text-xs text-gray-400">Click on the map to pick a location.</p>
          </div>
        </div>

        <div class="flex justify-end gap-3">
          <button type="button" (click)="goBack()" class="btn-secondary">Cancel</button>
          <button type="submit" [disabled]="loading()" class="btn-primary">
            {{ loading() ? 'Saving...' : (isEditing() ? 'Update Event' : 'Create Event') }}
          </button>
        </div>
      </form>
    </div>
  `
})
export class EventFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly eventService = inject(EventService);
  private readonly notificationService = inject(NotificationService);

  readonly loading = signal(false);
  readonly isEditing = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly mapLat = signal(33.8938);
  readonly mapLng = signal(35.5018);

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

  onSubmit() {
    if (this.eventForm.invalid) {
      this.eventForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    const raw = this.eventForm.getRawValue();
    const payload = {
      title: raw.title!,
      description: raw.description || undefined,
      location: raw.location || undefined,
      latitude: raw.latitude || undefined,
      longitude: raw.longitude || undefined,
      startDateTime: raw.startDateTime!,
      endDateTime: raw.endDateTime!
    };

    const request$ = this.isEditing()
      ? this.eventService.updateEvent(this.eventId!, { ...payload, id: this.eventId! })
      : this.eventService.createEvent(payload);

    request$.subscribe({
      next: () => {
        this.loading.set(false);
        this.notificationService.success(this.isEditing() ? 'Event updated' : 'Event created');
        this.router.navigate(['/admin/events']);
      },
      error: (err: any) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.error || 'Failed to save event');
      }
    });
  }

  goBack() {
    this.router.navigate(['/admin/events']);
  }

  private toDateTimeLocal(isoString: string): string {
    const d = new Date(isoString);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}
