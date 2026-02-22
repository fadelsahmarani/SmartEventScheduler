import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterModule],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <!-- Navigation -->
      <nav class="flex items-center justify-between px-8 py-4 border-b border-gray-100 bg-white/80 backdrop-blur-sm">
        <span class="text-xl font-bold text-indigo-600">SmartEventScheduler</span>
        <div class="flex gap-3">
          <a
            routerLink="/auth/login"
            class="rounded-lg px-4 py-2 text-sm font-medium text-indigo-600 border border-indigo-200 hover:bg-indigo-50 transition-colors"
          >
            Login
          </a>
          <a
            routerLink="/auth/register"
            class="rounded-lg px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
          >
            Get Started
          </a>
        </div>
      </nav>

      <!-- Hero -->
      <section class="flex flex-col items-center justify-center text-center px-6 pt-24 pb-16">
        <span class="inline-block mb-4 rounded-full bg-indigo-100 px-4 py-1 text-xs font-semibold text-indigo-700 uppercase tracking-wide">
          Powered by AI
        </span>

        <h1 class="text-5xl font-extrabold text-gray-900 leading-tight max-w-3xl">
          SmartEventScheduler
        </h1>

        <p class="mt-4 text-xl font-medium text-indigo-600">
          Intelligent Event Scheduling with AI
        </p>

        <p class="mt-6 max-w-xl text-base text-gray-500 leading-relaxed">
          Effortlessly plan, manage, and sync your events across Google Calendar and Microsoft Teams.
          Let Chronos AI handle scheduling conflicts, suggest optimal times, and keep your team in sync.
        </p>

        <div class="mt-10 flex flex-wrap gap-4 justify-center">
          <a
            routerLink="/auth/register"
            class="rounded-xl bg-indigo-600 px-8 py-3 text-sm font-semibold text-white shadow-lg hover:bg-indigo-700 transition-colors"
          >
            Get Started — it's free
          </a>
          <a
            routerLink="/auth/login"
            class="rounded-xl border border-gray-300 bg-white px-8 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Login
          </a>
        </div>
      </section>

      <!-- Features grid -->
      <section class="max-w-5xl mx-auto px-6 pb-24 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm">
          <div class="mb-3 text-2xl">📅</div>
          <h3 class="font-semibold text-gray-800">Smart Scheduling</h3>
          <p class="mt-2 text-sm text-gray-500">
            AI-powered conflict detection and optimal time suggestions for your team.
          </p>
        </div>
        <div class="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm">
          <div class="mb-3 text-2xl">🔗</div>
          <h3 class="font-semibold text-gray-800">Calendar Sync</h3>
          <p class="mt-2 text-sm text-gray-500">
            Seamlessly sync with Google Calendar and Microsoft Teams in real time.
          </p>
        </div>
        <div class="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm">
          <div class="mb-3 text-2xl">🤖</div>
          <h3 class="font-semibold text-gray-800">Chronos AI</h3>
          <p class="mt-2 text-sm text-gray-500">
            Chat with your AI scheduling assistant to create and manage events by conversation.
          </p>
        </div>
      </section>
    </div>
  `,
  styles: []
})
export class HomeComponent {}
