import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TokenService } from './token.service';

export interface CurrentUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  roles: string[];
}

export interface AuthResponse {
  token: string;
  email: string;
  fullName: string;
  roles: string[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  fullName: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly _http = inject(HttpClient);
  private readonly _router = inject(Router);
  private readonly _tokenService = inject(TokenService);

  private readonly _apiUrl = `${environment.apiUrl}/auth`;

  private readonly _currentUser = signal<CurrentUser | null>(null);

  readonly currentUser = this._currentUser.asReadonly();

  readonly isLoggedIn = computed(() => this._currentUser() !== null);

  constructor() {
    this.initializeFromToken();
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this._http.post<AuthResponse>(`${this._apiUrl}/login`, request).pipe(
      tap(response => this.handleAuthResponse(response))
    );
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this._http.post<AuthResponse>(`${this._apiUrl}/register`, request).pipe(
      tap(response => this.handleAuthResponse(response))
    );
  }

  logout(): void {
    this._tokenService.removeToken();
    this._currentUser.set(null);
    this._router.navigate(['/auth/login']);
  }

  isAuthenticated(): boolean {
    return this._tokenService.isTokenValid();
  }

  hasRole(role: string): boolean {
    const user = this._currentUser();
    if (!user) {
      return false;
    }
    return user.roles.includes(role);
  }

  hasAnyRole(roles: string[]): boolean {
    return roles.some(role => this.hasRole(role));
  }

  getPostLoginRoute(): string {
    return '/dashboard';
  }

  loadCurrentUser(): Observable<CurrentUser> {
    return this._http.get<CurrentUser>(`${this._apiUrl}/me`).pipe(
      tap(user => this._currentUser.set(user))
    );
  }

  private handleAuthResponse(response: AuthResponse): void {
    this._tokenService.setToken(response.token);
    this.initializeFromToken();
  }

  private initializeFromToken(): void {
    if (!this._tokenService.isTokenValid()) {
      this._currentUser.set(null);
      return;
    }

    const roles = this._tokenService.getUserRoles();
    const fullName = this._tokenService.getFullName();

    // Construct a minimal user from the token claims while a full /auth/me call is pending
    this._currentUser.set({
      id: '',
      username: fullName,
      email: '',
      fullName,
      roles
    });
  }
}
