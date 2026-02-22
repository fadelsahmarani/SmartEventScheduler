import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface EventListItem {
  id: number;
  title: string;
  location?: string;
  startDateTime: string;
  endDateTime: string;
  source: string;
  meetingLink?: string;
  createdByName: string;
  invitationCount: number;
}

export interface EventDetail {
  id: number;
  title: string;
  description?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  startDateTime: string;
  endDateTime: string;
  source: string;
  externalId?: string;
  meetingLink?: string;
  createdByUserId: number;
  createdByName: string;
  createdAt: string;
  invitations: InvitationInfo[];
}

export interface InvitationInfo {
  id: number;
  userId: number;
  userFullName: string;
  userEmail: string;
  rsvpStatus: string;
  invitedAt: string;
  respondedAt?: string;
}

export interface UpcomingEvent {
  id: number;
  title: string;
  location?: string;
  startDateTime: string;
  endDateTime: string;
  source: string;
  meetingLink?: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CreateEventRequest {
  title: string;
  description?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  startDateTime: string;
  endDateTime: string;
  invitedUserIds?: number[];
}

export interface UpdateEventRequest extends CreateEventRequest {
  id: number;
}

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/events`;

  getEvents(page = 1, pageSize = 10, search?: string, fromDate?: string, toDate?: string): Observable<PagedResult<EventListItem>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());
    if (search) params = params.set('search', search);
    if (fromDate) params = params.set('fromDate', fromDate);
    if (toDate) params = params.set('toDate', toDate);
    return this.http.get<PagedResult<EventListItem>>(this.apiUrl, { params });
  }

  getEventById(id: number): Observable<EventDetail> {
    return this.http.get<EventDetail>(`${this.apiUrl}/${id}`);
  }

  getUpcomingEvents(count = 10): Observable<UpcomingEvent[]> {
    const params = new HttpParams().set('count', count.toString());
    return this.http.get<UpcomingEvent[]>(`${this.apiUrl}/upcoming`, { params });
  }

  createEvent(data: CreateEventRequest): Observable<EventDetail> {
    return this.http.post<EventDetail>(this.apiUrl, data);
  }

  updateEvent(id: number, data: UpdateEventRequest): Observable<EventDetail> {
    return this.http.put<EventDetail>(`${this.apiUrl}/${id}`, { ...data, id });
  }

  deleteEvent(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
