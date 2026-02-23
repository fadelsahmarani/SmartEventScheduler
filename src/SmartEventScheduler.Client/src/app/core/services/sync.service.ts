import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ConnectionStatus {
  provider: string;
  isConnected: boolean;
  connectedAt?: string;
  tokenExpiry?: string;
}

export interface ConnectRequest {
  provider: number;
  accessToken: string;
  refreshToken?: string;
  tokenExpiry?: string;
}

@Injectable({ providedIn: 'root' })
export class SyncService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/sync`;

  connect(provider: string, accessToken: string, refreshToken?: string, tokenExpiry?: string): Observable<any> {
    const providerNum = provider === 'Teams' ? 0 : 1;
    return this.http.post(`${this.apiUrl}/connect`, { provider: providerNum, accessToken, refreshToken, tokenExpiry });
  }

  disconnect(provider: string): Observable<any> {
    const providerNum = provider === 'Teams' ? 0 : 1;
    return this.http.delete(`${this.apiUrl}/disconnect/${providerNum}`);
  }

  triggerSync(provider: string): Observable<any> {
    const providerNum = provider === 'Teams' ? 0 : 1;
    return this.http.post(`${this.apiUrl}/trigger/${providerNum}`, {});
  }

  getConnectionStatus(): Observable<ConnectionStatus[]> {
    return this.http.get<ConnectionStatus[]>(`${this.apiUrl}/status`);
  }

  getGoogleAuthUrl(): Observable<{ url: string }> {
    return this.http.get<{ url: string }>(`${environment.apiUrl}/oauth/google/url`);
  }

  getTeamsAuthUrl(): Observable<{ url: string }> {
    return this.http.get<{ url: string }>(`${environment.apiUrl}/oauth/teams/url`);
  }
}
