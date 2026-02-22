import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { HeaderComponent } from '../header/header.component';
import { ChatSidebarComponent } from '../../features/chat/chat-sidebar.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent, ChatSidebarComponent],
  template: `
    <div class="flex h-screen bg-warm-bg">
      <app-sidebar [collapsed]="sidebarCollapsed" (toggle)="sidebarCollapsed = !sidebarCollapsed" />
      <div class="flex-1 flex flex-col overflow-hidden">
        <app-header (toggleSidebar)="sidebarCollapsed = !sidebarCollapsed" />
        <div class="flex-1 flex overflow-hidden">
          <main class="flex-1 overflow-y-auto p-6">
            <router-outlet />
          </main>
          <app-chat-sidebar class="hidden lg:block" />
        </div>
      </div>
    </div>
  `
})
export class AdminLayoutComponent {
  sidebarCollapsed = false;
}
