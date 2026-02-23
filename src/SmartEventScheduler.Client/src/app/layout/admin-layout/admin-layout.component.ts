import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../header/header.component';
import { ChatSidebarComponent } from '../../features/chat/chat-sidebar.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, ChatSidebarComponent],
  template: `
    <div class="flex flex-col h-screen bg-warm-bg">
      <app-header />
      <div class="flex-1 flex overflow-hidden">
        <main class="flex-1 overflow-y-auto p-5">
          <router-outlet />
        </main>
        <app-chat-sidebar class="hidden lg:block" />
      </div>
    </div>
  `
})
export class AdminLayoutComponent {}
