import { Component } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  template: `
    <div class="min-h-screen bg-warm-bg">
      <header class="bg-white border-b border-gray-200 shadow-sm">
        <div class="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <a routerLink="/" class="text-xl font-bold text-scheduler-900">SmartEventScheduler</a>
          <div class="flex items-center gap-4">
            <a routerLink="/auth/login" class="text-sm font-medium text-scheduler-600 hover:text-scheduler-700">Sign in</a>
            <a routerLink="/auth/register" class="btn-primary text-sm">Get Started</a>
          </div>
        </div>
      </header>
      <router-outlet />
    </div>
  `
})
export class PublicLayoutComponent {}
