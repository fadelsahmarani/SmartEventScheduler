import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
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
          <h2 class="text-xl font-semibold text-gray-800 mb-6">Create your account</h2>

          <!-- Error Banner -->
          @if (errorMessage()) {
            <div class="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
              {{ errorMessage() }}
            </div>
          }

          <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" novalidate>
            <!-- Full Name -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-gray-700 mb-1" for="fullName">
                Full name
              </label>
              <input
                id="fullName"
                type="text"
                formControlName="fullName"
                class="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                [class.border-red-400]="isInvalid('fullName')"
                [class.border-gray-300]="!isInvalid('fullName')"
                placeholder="Jane Doe"
              />
              @if (isInvalid('fullName')) {
                <p class="mt-1 text-xs text-red-500">Full name is required.</p>
              }
            </div>

            <!-- Username -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-gray-700 mb-1" for="username">
                Username
              </label>
              <input
                id="username"
                type="text"
                formControlName="username"
                class="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                [class.border-red-400]="isInvalid('username')"
                [class.border-gray-300]="!isInvalid('username')"
                placeholder="janedoe"
              />
              @if (isInvalid('username')) {
                <p class="mt-1 text-xs text-red-500">Username must be at least 3 characters.</p>
              }
            </div>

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
                placeholder="Min. 8 characters"
              />
              @if (isInvalid('password')) {
                <p class="mt-1 text-xs text-red-500">Password must be at least 8 characters.</p>
              }
            </div>

            <!-- Submit -->
            <button
              type="submit"
              [disabled]="isLoading()"
              class="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60 transition-colors"
            >
              @if (isLoading()) {
                <span>Creating account...</span>
              } @else {
                <span>Create account</span>
              }
            </button>
          </form>

          <!-- Login link -->
          <p class="mt-6 text-center text-sm text-gray-500">
            Already have an account?
            <a routerLink="/auth/login" class="font-medium text-indigo-600 hover:text-indigo-500">
              Sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class RegisterComponent {
  private readonly _fb = inject(FormBuilder);
  private readonly _router = inject(Router);
  private readonly _authService = inject(AuthService);

  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly registerForm = this._fb.group({
    fullName: ['', Validators.required],
    username: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  isInvalid(field: string): boolean {
    const control = this.registerForm.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const payload = this.registerForm.getRawValue();

    this._authService.register({
      fullName: payload.fullName!,
      username: payload.username!,
      email: payload.email!,
      password: payload.password!
    }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this._router.navigate(['/admin/dashboard']);
      },
      error: (err: Error) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.message ?? 'Registration failed. Please try again.');
      }
    });
  }
}
