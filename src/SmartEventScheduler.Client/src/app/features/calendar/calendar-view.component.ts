import { Component, inject, signal, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventClickArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { EventService, EventListItem } from '../../core/services/event.service';

type CalendarView = 'dayGridMonth' | 'timeGridWeek';

@Component({
  selector: 'app-calendar-view',
  standalone: true,
  imports: [CommonModule, FullCalendarModule],
  template: `
    <div class="flex flex-col h-full gap-3">
      <div class="flex justify-end gap-2">
        <button
          (click)="setView('dayGridMonth')"
          [class.bg-indigo-600]="activeView() === 'dayGridMonth'"
          [class.text-white]="activeView() === 'dayGridMonth'"
          [class.border-indigo-600]="activeView() === 'dayGridMonth'"
          class="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium hover:bg-gray-50 transition-colors"
        >
          Month
        </button>
        <button
          (click)="setView('timeGridWeek')"
          [class.bg-indigo-600]="activeView() === 'timeGridWeek'"
          [class.text-white]="activeView() === 'timeGridWeek'"
          [class.border-indigo-600]="activeView() === 'timeGridWeek'"
          class="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium hover:bg-gray-50 transition-colors"
        >
          Week
        </button>
      </div>

      @if (isBrowser && calendarOptions()) {
        <div class="flex-1 min-h-0">
          <full-calendar [options]="calendarOptions()!" class="h-full" />
        </div>
      } @else {
        <div class="flex items-center justify-center flex-1 text-sm text-gray-400">
          Loading calendar...
        </div>
      }
    </div>
  `,
  styles: [`
    :host ::ng-deep .fc {
      height: 100%;
      font-size: 0.8rem;
    }
    :host ::ng-deep .fc-toolbar-title {
      font-size: 1rem;
      font-weight: 600;
    }
    :host ::ng-deep .fc-event {
      cursor: pointer;
      border-radius: 4px;
    }
  `]
})
export class CalendarViewComponent implements OnInit {
  private readonly _router = inject(Router);
  private readonly _eventService = inject(EventService);
  private readonly _platformId = inject(PLATFORM_ID);

  readonly activeView = signal<CalendarView>('dayGridMonth');
  readonly calendarOptions = signal<CalendarOptions | null>(null);
  readonly isBrowser = isPlatformBrowser(this._platformId);

  ngOnInit(): void {
    if (!this.isBrowser) return;

    this._eventService.getEvents(1, 200).subscribe({
      next: (result) => this.buildCalendarOptions(result.items),
      error: () => this.buildCalendarOptions([])
    });
  }

  private buildCalendarOptions(events: EventListItem[]): void {
    this.calendarOptions.set({
      plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
      initialView: this.activeView(),
      headerToolbar: {
        left: 'prev,next today',
        center: 'title',
        right: ''
      },
      height: '100%',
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

  setView(view: CalendarView): void {
    this.activeView.set(view);
    this.calendarOptions.update(opts =>
      opts ? { ...opts, initialView: view } : opts
    );
  }

  private onEventClick(info: EventClickArg): void {
    const eventId = info.event.extendedProps['eventId'];
    if (eventId) {
      this._router.navigate(['/admin/events', eventId]);
    }
  }

  private getEventColor(source: string | undefined): string {
    switch (source?.toLowerCase()) {
      case 'google': return '#3b82f6';
      case 'teams': return '#8b5cf6';
      default: return '#6366f1';
    }
  }
}
