import { Component, inject, signal, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventClickArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { EventService, EventListItem } from '../../core/services/event.service';

@Component({
  selector: 'app-calendar-view',
  standalone: true,
  imports: [CommonModule, FullCalendarModule],
  template: `
    @if (calendarOptions()) {
      <full-calendar [options]="calendarOptions()!" />
    } @else {
      <div class="flex items-center justify-center h-96 gap-2">
        <div class="spinner"></div>
      </div>
    }
  `,
  styles: [`
    :host ::ng-deep .fc-toolbar-title { font-size: 1rem; font-weight: 600; }
    :host ::ng-deep .fc-event { cursor: pointer; border-radius: 4px; }
  `]
})
export class CalendarViewComponent implements OnInit {
  private readonly _router = inject(Router);
  private readonly _eventService = inject(EventService);
  private readonly _platformId = inject(PLATFORM_ID);

  readonly calendarOptions = signal<CalendarOptions | null>(null);

  ngOnInit(): void {
    this.loadCalendarEvents();
  }

  loadCalendarEvents(): void {
    if (!isPlatformBrowser(this._platformId)) return;

    this._eventService.getEvents(1, 200).subscribe({
      next: (result) => this.buildCalendarOptions(result.items),
      error: () => this.buildCalendarOptions([])
    });
  }

  private buildCalendarOptions(events: EventListItem[]): void {
    this.calendarOptions.set({
      plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
      initialView: 'dayGridMonth',
      headerToolbar: {
        left: 'prev,next today',
        center: 'title',
        right: 'dayGridMonth,timeGridWeek'
      },
      height: 'auto',
      events: events.map(e => ({
        id: String(e.id),
        title: e.title,
        start: e.startDateTime,
        end: e.endDateTime,
        color: this.getEventColor(e.source),
        extendedProps: { eventId: e.id }
      })),
      eventClick: (info: EventClickArg) => this.onEventClick(info),
      editable: false,
      selectable: false,
      dayMaxEvents: true
    });
  }

  private onEventClick(info: EventClickArg): void {
    const eventId = info.event.extendedProps['eventId'];
    if (eventId) {
      this._router.navigate(['/admin/events', eventId]);
    }
  }

  private getEventColor(source: string | undefined): string {
    switch (source) {
      case 'Google': return '#3b82f6';
      case 'Teams': return '#8b5cf6';
      default: return '#6366f1';
    }
  }
}
