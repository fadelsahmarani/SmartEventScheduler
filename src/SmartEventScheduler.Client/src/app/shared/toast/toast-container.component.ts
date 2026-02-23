import { Component, inject } from '@angular/core';
import { NotificationService, Notification } from '../../core/services/notification.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="fixed top-4 right-4 z-[60] flex flex-col gap-2">
      @for (n of notificationService.notifications(); track n.id) {
        <div class="w-80 bg-white rounded-lg shadow-panel border border-gray-100 overflow-hidden animate-slide-in-right"
          [class.border-l-4]="true"
          [class.border-l-green-500]="n.type === 'success'"
          [class.border-l-red-500]="n.type === 'error'"
          [class.border-l-amber-500]="n.type === 'warning'"
          [class.border-l-blue-500]="n.type === 'info'">
          <div class="flex items-start gap-3 p-3">
            <!-- Icon -->
            <div class="flex-shrink-0 mt-0.5">
              @switch (n.type) {
                @case ('success') {
                  <svg class="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                  </svg>
                }
                @case ('error') {
                  <svg class="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                  </svg>
                }
                @case ('warning') {
                  <svg class="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                  </svg>
                }
                @default {
                  <svg class="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                }
              }
            </div>
            <!-- Message -->
            <p class="flex-1 text-sm text-gray-700">{{ n.message }}</p>
            <!-- Dismiss -->
            <button (click)="notificationService.dismiss(n.id)"
              class="flex-shrink-0 text-gray-300 hover:text-gray-500 transition-colors">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>
          <!-- Progress bar -->
          <div class="h-0.5 bg-gray-100">
            <div class="h-full animate-shrink-bar"
              [class.bg-green-500]="n.type === 'success'"
              [class.bg-red-500]="n.type === 'error'"
              [class.bg-amber-500]="n.type === 'warning'"
              [class.bg-blue-500]="n.type === 'info'">
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class ToastContainerComponent {
  readonly notificationService = inject(NotificationService);
}
