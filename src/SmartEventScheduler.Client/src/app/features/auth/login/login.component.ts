import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="min-h-screen flex">
      <!-- Left brand panel -->
      <div class="hidden lg:flex lg:w-1/2 bg-scheduler-900 relative overflow-hidden flex-col items-center justify-center px-12">
        <!-- Geometric pattern -->
        <div class="absolute inset-0 opacity-[0.07]">
          <svg class="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" stroke-width="0.5"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>
        <div class="absolute top-1/4 -left-20 w-80 h-80 rounded-full border border-white/10"></div>
        <div class="absolute bottom-1/4 -right-16 w-64 h-64 rounded-full border border-white/10"></div>

        <div class="relative z-10 text-center">
          <div class="inline-flex items-center justify-center w-14 h-14 bg-white/10 rounded-2xl mb-6 backdrop-blur-sm">
            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
            </svg>
          </div>
          <h1 class="text-3xl font-bold text-white">SmartScheduler</h1>
          <p class="mt-3 text-scheduler-300 text-sm leading-relaxed max-w-xs mx-auto">
            Intelligent event scheduling powered by AI. Organize, sync, and manage your calendar effortlessly.
          </p>
        </div>
      </div>

      <!-- Right form panel -->
      <div class="w-full lg:w-1/2 flex flex-col bg-white">
        <!-- Mobile brand header -->
        <div class="lg:hidden px-6 pt-8 pb-4 text-center">
          <div class="inline-flex items-center gap-2">
            <div class="w-8 h-8 bg-scheduler-600 rounded-lg flex items-center justify-center">
              <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
            </div>
            <span class="text-lg font-bold text-gray-900">SmartScheduler</span>
          </div>
        </div>

        <div class="flex-1 flex items-center justify-center px-6 py-12">
          <div class="w-full max-w-sm">
            <h2 class="text-xl font-semibold text-gray-900 mb-1">Welcome back</h2>
            <p class="text-sm text-gray-500 mb-8">Sign in to your account</p>

            @if (errorMessage()) {
              <div class="mb-5 rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700">
                {{ errorMessage() }}
              </div>
            }

            <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" novalidate class="flex flex-col gap-5">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                <input type="email" formControlName="email" placeholder="you@example.com"
                  class="input-field focus:bg-gray-50" [class.border-red-400]="isInvalid('email')" />
                @if (isInvalid('email')) {
                  <p class="mt-1 text-xs text-red-500">Please enter a valid email.</p>
                }
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                <input type="password" formControlName="password" placeholder="••••••••"
                  class="input-field focus:bg-gray-50" [class.border-red-400]="isInvalid('password')" />
                @if (isInvalid('password')) {
                  <p class="mt-1 text-xs text-red-500">Password is required.</p>
                }
              </div>

              <button type="submit" [disabled]="isLoading()" class="btn-primary w-full h-10 mt-1 flex items-center justify-center gap-2">
                @if (isLoading()) {
                  <div class="spinner !w-4 !h-4 !border-white/30 !border-t-white"></div>
                  <span>Signing in...</span>
                } @else {
                  <span>Sign in</span>
                }
              </button>
            </form>

            <p class="mt-8 text-center text-sm text-gray-500">
              No account?
              <a routerLink="/auth/register" class="font-medium text-scheduler-600 hover:text-scheduler-700">Create one</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private readonly _fb = inject(FormBuilder);
  private readonly _router = inject(Router);
  private readonly _authService = inject(AuthService);

  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly loginForm = this._fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  isInvalid(field: string): boolean {
    const control = this.loginForm.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    this.isLoading.set(true);
    this.errorMessage.set(null);
    const { email, password } = this.loginForm.getRawValue();
    this._authService.login({ email: email!, password: password! }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this._router.navigate(['/admin/dashboard']);
      },
      error: (err: any) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.error || 'Invalid email or password.');
      }
    });
  }
}
