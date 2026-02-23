import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type RSVPStatus = 'Upcoming' | 'Attending' | 'Maybe' | 'Declined';

export interface MyInvitation {
  id: number;
  eventId: number;
  eventTitle: string;
  eventStartDateTime: string;
  eventEndDateTime: string;
  eventLocation?: string;
  meetingLink?: string;
  invitedByName: string;
  rsvpStatus: RSVPStatus;
  invitedAt: string;
  respondedAt?: string;
}

@Injectable({ providedIn: 'root' })
export class InvitationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/invitations`;

  getMyInvitations(): Observable<MyInvitation[]> {
    return this.http.get<MyInvitation[]>(this.apiUrl);
  }

  respondToInvitation(id: number, status: RSVPStatus): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}/rsvp`, { status });
  }
}
