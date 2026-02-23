import { Component, inject } from '@angular/core';
import { ConfirmService } from './confirm.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (confirmService.state(); as s) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 animate-fade-in" (click)="confirmService.respond(false)">
        <div class="bg-white rounded-xl shadow-panel w-full max-w-sm mx-4 p-5 animate-scale-in" (click)="$event.stopPropagation()">
          <h3 class="text-base font-semibold text-gray-900">{{ s.title }}</h3>
          <p class="mt-2 text-sm text-gray-500 leading-relaxed">{{ s.message }}</p>
          <div class="mt-5 flex justify-end gap-2">
            <button (click)="confirmService.respond(false)" class="btn-secondary text-sm">{{ s.cancelText }}</button>
            <button (click)="confirmService.respond(true)"
              [class]="s.variant === 'danger' ? 'btn-danger text-sm' : 'btn-primary text-sm'">
              {{ s.confirmText }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class ConfirmDialogComponent {
  readonly confirmService = inject(ConfirmService);
}
