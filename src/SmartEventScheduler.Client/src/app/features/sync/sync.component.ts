import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { SyncService } from '../../core/services/sync.service';
import { NotificationService } from '../../core/services/notification.service';

interface ConnectionStatus {
  provider: string;
  isConnected: boolean;
  connectedAt?: string;
  tokenExpiry?: string;
}

@Component({
  selector: 'app-sync',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex flex-col gap-5">
      <div>
        <h1 class="text-xl font-bold text-gray-900">Calendar Sync</h1>
        <p class="mt-0.5 text-sm text-gray-500">Connect your external calendars to sync events and meeting links.</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <!-- Google Calendar Card -->
        <div class="card">
          <div class="flex items-center gap-3 mb-4">
            <div class="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <svg class="w-6 h-6 text-red-600" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19.5 3h-3V1.5h-1.5V3h-6V1.5H7.5V3h-3C3.675 3 3 3.675 3 4.5v15c0 .825.675 1.5 1.5 1.5h15c.825 0 1.5-.675 1.5-1.5v-15c0-.825-.675-1.5-1.5-1.5zm0 16.5h-15V8.25h15v11.25z"/>
              </svg>
            </div>
            <div>
              <h3 class="font-semibold text-gray-900">Google Calendar</h3>
              <p class="text-sm text-gray-500">Sync events and Google Meet links</p>
            </div>
          </div>
          <div class="mb-4">
            @if (googleConnected()) {
              <span class="badge-attending">Connected</span>
              @if (googleStatus()?.connectedAt) {
                <span class="text-xs text-gray-400 ml-2">since {{ googleStatus()?.connectedAt | date:'short' }}</span>
              }
            } @else {
              <span class="badge-declined">Disconnected</span>
            }
          </div>
          <div class="flex gap-2">
            @if (googleConnected()) {
              <button (click)="syncNow('Google')" [disabled]="syncing()" class="btn-primary text-sm">
                {{ syncing() ? 'Syncing...' : 'Sync Now' }}
              </button>
              <button (click)="disconnect('Google')" class="btn-danger text-sm">Disconnect</button>
            } @else {
              <button (click)="connect('Google')" [disabled]="connecting()" class="btn-primary text-sm">
                {{ connecting() ? 'Connecting...' : 'Connect' }}
              </button>
            }
          </div>
        </div>

        <!-- Microsoft Teams Card -->
        <div class="card">
          <div class="flex items-center gap-3 mb-4">
            <div class="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <svg class="w-6 h-6 text-purple-600" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19.5 3h-3V1.5h-1.5V3h-6V1.5H7.5V3h-3C3.675 3 3 3.675 3 4.5v15c0 .825.675 1.5 1.5 1.5h15c.825 0 1.5-.675 1.5-1.5v-15c0-.825-.675-1.5-1.5-1.5zm0 16.5h-15V8.25h15v11.25z"/>
              </svg>
            </div>
            <div>
              <h3 class="font-semibold text-gray-900">Microsoft Teams</h3>
              <p class="text-sm text-gray-500">Sync events and Teams meeting links</p>
            </div>
          </div>
          <div class="mb-4">
            @if (teamsConnected()) {
              <span class="badge-attending">Connected</span>
              @if (teamsStatus()?.connectedAt) {
                <span class="text-xs text-gray-400 ml-2">since {{ teamsStatus()?.connectedAt | date:'short' }}</span>
              }
            } @else {
              <span class="badge-declined">Disconnected</span>
            }
          </div>
          <div class="flex gap-2">
            @if (teamsConnected()) {
              <button (click)="syncNow('Teams')" [disabled]="syncing()" class="btn-primary text-sm">
                {{ syncing() ? 'Syncing...' : 'Sync Now' }}
              </button>
              <button (click)="disconnect('Teams')" class="btn-danger text-sm">Disconnect</button>
            } @else {
              <button (click)="connect('Teams')" class="btn-primary text-sm">Connect</button>
            }
          </div>
        </div>
      </div>
    </div>
  `
})
export class SyncComponent implements OnInit {
  private syncService = inject(SyncService);
  private notificationService = inject(NotificationService);
  private route = inject(ActivatedRoute);

  statuses = signal<ConnectionStatus[]>([]);
  syncing = signal(false);
  connecting = signal(false);

  googleStatus = () => this.statuses().find(s => s.provider === 'Google');
  teamsStatus = () => this.statuses().find(s => s.provider === 'Teams');
  googleConnected = () => this.googleStatus()?.isConnected ?? false;
  teamsConnected = () => this.teamsStatus()?.isConnected ?? false;

  ngOnInit() {
    this.loadStatus();
    this.handleOAuthCallback();
  }

  loadStatus() {
    this.syncService.getConnectionStatus().subscribe({
      next: (data) => this.statuses.set(data),
      error: () => this.notificationService.error('Failed to load connection status')
    });
  }

  private handleOAuthCallback() {
    const params = this.route.snapshot.queryParamMap;
    if (params.get('oauth_success') === 'true') {
      // Read tokens from URL fragment
      const fragment = window.location.hash.substring(1);
      const fragParams = new URLSearchParams(fragment);
      const accessToken = fragParams.get('access_token');
      const refreshToken = fragParams.get('refresh_token') || undefined;
      const expiresIn = fragParams.get('expires_in');
      const provider = fragParams.get('provider') || 'Google';

      if (accessToken) {
        const tokenExpiry = expiresIn
          ? new Date(Date.now() + parseInt(expiresIn) * 1000).toISOString()
          : undefined;

        this.syncService.connect(provider, accessToken, refreshToken, tokenExpiry).subscribe({
          next: () => {
            this.notificationService.success(`${provider} connected successfully`);
            this.loadStatus();
            // Clean URL
            window.history.replaceState({}, '', '/admin/sync');
          },
          error: () => this.notificationService.error(`Failed to save ${provider} connection`)
        });
      }
    }

    if (params.get('error')) {
      this.notificationService.error('OAuth failed: ' + params.get('error'));
      window.history.replaceState({}, '', '/admin/sync');
    }
  }

  connect(provider: string) {
    if (provider === 'Google') {
      this.connecting.set(true);
      this.syncService.getGoogleAuthUrl().subscribe({
        next: (res) => {
          window.location.href = res.url;
        },
        error: () => {
          this.connecting.set(false);
          this.notificationService.error('Failed to start Google OAuth. Check server configuration.');
        }
      });
    } else {
      this.notificationService.warning('Microsoft Teams OAuth requires Azure AD configuration.');
    }
  }

  disconnect(provider: string) {
    this.syncService.disconnect(provider).subscribe({
      next: () => {
        this.notificationService.success(`${provider} disconnected`);
        this.loadStatus();
      },
      error: () => this.notificationService.error(`Failed to disconnect ${provider}`)
    });
  }

  syncNow(provider: string) {
    this.syncing.set(true);
    this.syncService.triggerSync(provider).subscribe({
      next: (res: any) => {
        this.notificationService.success(`Synced ${res.syncedCount} events from ${provider}`);
        this.syncing.set(false);
      },
      error: () => {
        this.notificationService.error(`Failed to sync ${provider} events`);
        this.syncing.set(false);
      }
    });
  }
}
