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
    <div class="min-h-screen flex items-center justify-center bg-gray-50">
      <div class="w-full max-w-md">
        <!-- Branding -->
        <div class="text-center mb-8">
          <h1 class="text-3xl font-bold text-indigo-600">SmartEventScheduler</h1>
          <p class="mt-2 text-sm text-gray-500">Intelligent Event Scheduling with AI</p>
        </div>

        <!-- Card -->
        <div class="bg-white rounded-2xl shadow-lg p-8">
          <h2 class="text-xl font-semibold text-gray-800 mb-6">Sign in to your account</h2>

          <!-- Error Banner -->
          @if (errorMessage()) {
            <div class="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
              {{ errorMessage() }}
            </div>
          }

          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" novalidate>
            <!-- Email -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-gray-700 mb-1" for="email">
                Email address
              </label>
              <input
                id="email"
                type="email"
                formControlName="email"
                class="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                [class.border-red-400]="isInvalid('email')"
                [class.border-gray-300]="!isInvalid('email')"
                placeholder="you@example.com"
              />
              @if (isInvalid('email')) {
                <p class="mt-1 text-xs text-red-500">Please enter a valid email address.</p>
              }
            </div>

            <!-- Password -->
            <div class="mb-6">
              <label class="block text-sm font-medium text-gray-700 mb-1" for="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                formControlName="password"
                class="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                [class.border-red-400]="isInvalid('password')"
                [class.border-gray-300]="!isInvalid('password')"
                placeholder="••••••••"
              />
              @if (isInvalid('password')) {
                <p class="mt-1 text-xs text-red-500">Password is required.</p>
              }
            </div>

            <!-- Submit -->
            <button
              type="submit"
              [disabled]="isLoading()"
              class="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60 transition-colors"
            >
              @if (isLoading()) {
                <span>Signing in...</span>
              } @else {
                <span>Sign in</span>
              }
            </button>
          </form>

          <!-- Register link -->
          <p class="mt-6 text-center text-sm text-gray-500">
            Don't have an account?
            <a routerLink="/auth/register" class="font-medium text-indigo-600 hover:text-indigo-500">
              Create one
            </a>
          </p>
        </div>
      </div>
    </div>
  `,
  styles: []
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
      error: (err: Error) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.message ?? 'Invalid email or password. Please try again.');
      }
    });
  }
}
