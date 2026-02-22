import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type InvitationStatus = 'pending' | 'accepted' | 'declined';

export interface Invitation {
  id: string;
  eventId: string;
  eventTitle: string;
  eventStartDateTime: string;
  eventEndDateTime: string;
  eventLocation?: string;
  organizerId: string;
  organizerName: string;
  inviteeId: string;
  inviteeName: string;
  status: InvitationStatus;
  respondedAt?: string;
  createdAt: string;
}

export interface InvitationResponse {
  id: string;
  status: InvitationStatus;
}

@Injectable({
  providedIn: 'root'
})
export class InvitationService {
  private readonly _http = inject(HttpClient);
  private readonly _apiUrl = `${environment.apiUrl}/invitations`;

  getMyInvitations(): Observable<Invitation[]> {
    return this._http.get<Invitation[]>(this._apiUrl);
  }

  respondToInvitation(id: string, status: InvitationStatus): Observable<InvitationResponse> {
    return this._http.put<InvitationResponse>(`${this._apiUrl}/${id}/respond`, { status });
  }
}
