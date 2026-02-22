import { Injectable } from '@angular/core';

const TOKEN_KEY = 'smarteventscheduler_token';

interface JwtPayload {
  sub?: string;
  nameid?: string;
  unique_name?: string;
  email?: string;
  given_name?: string;
  family_name?: string;
  name?: string;
  role?: string | string[];
  roles?: string | string[];
  exp?: number;
  iat?: number;
  nbf?: number;
  [key: string]: unknown;
}

@Injectable({
  providedIn: 'root'
})
export class TokenService {

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  setToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  }

  removeToken(): void {
    localStorage.removeItem(TOKEN_KEY);
  }

  isTokenValid(): boolean {
    const token = this.getToken();
    if (!token) {
      return false;
    }

    const payload = this.decodeToken(token);
    if (!payload) {
      return false;
    }

    if (payload.exp === undefined) {
      return true;
    }

    const nowInSeconds = Math.floor(Date.now() / 1000);
    return payload.exp > nowInSeconds;
  }

  getUserRoles(): string[] {
    const token = this.getToken();
    if (!token) {
      return [];
    }

    const payload = this.decodeToken(token);
    if (!payload) {
      return [];
    }

    const rolesClaim = payload['role'] ?? payload['roles'];

    if (Array.isArray(rolesClaim)) {
      return rolesClaim.filter((r): r is string => typeof r === 'string');
    }

    if (typeof rolesClaim === 'string') {
      return [rolesClaim];
    }

    return [];
  }

  getFullName(): string {
    const token = this.getToken();
    if (!token) {
      return '';
    }

    const payload = this.decodeToken(token);
    if (!payload) {
      return '';
    }

    if (typeof payload['name'] === 'string' && payload['name']) {
      return payload['name'];
    }

    const given = typeof payload['given_name'] === 'string' ? payload['given_name'] : '';
    const family = typeof payload['family_name'] === 'string' ? payload['family_name'] : '';
    const combined = `${given} ${family}`.trim();
    if (combined) {
      return combined;
    }

    if (typeof payload['unique_name'] === 'string' && payload['unique_name']) {
      return payload['unique_name'];
    }

    return '';
  }

  private decodeToken(token: string): JwtPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return null;
      }

      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '=');
      const jsonPayload = decodeURIComponent(
        atob(padded)
          .split('')
          .map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
          .join('')
      );

      return JSON.parse(jsonPayload) as JwtPayload;
    } catch {
      return null;
    }
  }
}
