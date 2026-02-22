import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface Notification {
  id: string;
  type: NotificationType;
  message: string;
}

const DEFAULT_DURATION_MS = 5000;

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly _notifications = signal<Notification[]>([]);

  readonly notifications = this._notifications.asReadonly();

  show(type: NotificationType, message: string, duration = DEFAULT_DURATION_MS): string {
    const id = this.generateId();
    const notification: Notification = { id, type, message };

    this._notifications.update(current => [...current, notification]);

    if (duration > 0) {
      setTimeout(() => this.dismiss(id), duration);
    }

    return id;
  }

  success(message: string, duration?: number): string {
    return this.show('success', message, duration);
  }

  error(message: string, duration?: number): string {
    return this.show('error', message, duration);
  }

  warning(message: string, duration?: number): string {
    return this.show('warning', message, duration);
  }

  info(message: string, duration?: number): string {
    return this.show('info', message, duration);
  }

  dismiss(id: string): void {
    this._notifications.update(current => current.filter(n => n.id !== id));
  }

  dismissAll(): void {
    this._notifications.set([]);
  }

  private generateId(): string {
    return `notif_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }
}
