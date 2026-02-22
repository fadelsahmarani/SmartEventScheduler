import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type MessageRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface SendMessageRequest {
  message: string;
}

export interface SendMessageResponse {
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
}

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private readonly _http = inject(HttpClient);
  private readonly _apiUrl = `${environment.apiUrl}/chat`;

  createSession(): Observable<ChatSession> {
    return this._http.post<ChatSession>(`${this._apiUrl}/sessions`, {});
  }

  sendMessage(sessionId: string, message: string): Observable<SendMessageResponse> {
    const body: SendMessageRequest = { message };
    return this._http.post<SendMessageResponse>(
      `${this._apiUrl}/sessions/${sessionId}/messages`,
      body
    );
  }

  getMessages(sessionId: string): Observable<ChatMessage[]> {
    return this._http.get<ChatMessage[]>(`${this._apiUrl}/sessions/${sessionId}/messages`);
  }
}
