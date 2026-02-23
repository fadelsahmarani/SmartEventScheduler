import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService, ChatMessage as ServiceChatMessage } from '../../core/services/chat.service';
import { marked } from 'marked';

interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: string;
  html?: string;
}

@Component({
  selector: 'app-chat-sidebar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="w-72 bg-white border-l border-gray-100 flex flex-col h-full">
      <!-- Header -->
      <div class="px-3 py-2 border-b border-gray-100 bg-scheduler-900 text-white">
        <div class="flex items-center gap-2">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/>
          </svg>
          <span class="font-semibold text-xs">Chronos AI Assistant</span>
        </div>
        <p class="text-[10px] text-scheduler-300 mt-0.5">Ask me about your schedule</p>
      </div>

      <!-- Messages -->
      <div #messagesContainer class="flex-1 overflow-y-auto p-3 space-y-2">
        @if (messages().length === 0) {
          <div class="text-center text-gray-400 text-xs mt-8">
            <p class="font-medium text-sm">Hi! I'm Chronos</p>
            <p class="mt-1 leading-relaxed">Ask me to find events, check your schedule, or create new events.</p>
          </div>
        }
        @for (msg of messages(); track msg.id || $index) {
          <div [class]="msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'">
            <div [class]="msg.role === 'user'
              ? 'bg-scheduler-600 text-white rounded-2xl rounded-br-sm px-3 py-1.5 max-w-[85%] text-xs shadow-sm'
              : 'bg-gray-100 text-gray-800 rounded-2xl rounded-bl-sm px-3 py-1.5 max-w-[85%] text-xs shadow-sm chat-markdown'">
              @if (msg.role === 'assistant' && msg.html) {
                <div [innerHTML]="msg.html"></div>
              } @else {
                {{ msg.content }}
              }
            </div>
          </div>
        }
        @if (loading()) {
          <div class="flex justify-start">
            <div class="bg-gray-100 rounded-2xl rounded-bl-sm px-3 py-2 shadow-sm">
              <div class="flex gap-1">
                <div class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0ms"></div>
                <div class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 150ms"></div>
                <div class="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 300ms"></div>
              </div>
            </div>
          </div>
        }
      </div>

      <!-- Input -->
      <div class="p-2 border-t border-gray-100">
        <div class="flex gap-1.5">
          <input
            [(ngModel)]="userInput"
            (keydown.enter)="sendMessage()"
            [disabled]="loading()"
            placeholder="Ask Chronos..."
            class="input-field !h-8 text-xs flex-1" />
          <button
            (click)="sendMessage()"
            [disabled]="loading() || !userInput.trim()"
            class="btn-primary !px-2 !py-1.5 text-xs">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: flex; }
  `]
})
export class ChatSidebarComponent {
  @ViewChild('messagesContainer') messagesContainer!: ElementRef;

  private chatService = inject(ChatService);
  private markdownCache = new Map<string, string>();

  messages = signal<ChatMessage[]>([]);
  loading = signal(false);
  userInput = '';
  private sessionId: string | null = null;

  async sendMessage() {
    const message = this.userInput.trim();
    if (!message || this.loading()) return;

    this.userInput = '';

    // Add user message optimistically
    this.messages.update(msgs => [...msgs, { role: 'user', content: message }]);
    this.scrollToBottom();

    this.loading.set(true);

    try {
      // Create session if needed
      if (!this.sessionId) {
        const session = await this.chatService.createSession().toPromise();
        this.sessionId = session!.id;
      }

      const response = await this.chatService.sendMessage(this.sessionId!, message).toPromise();
      if (response) {
        // Replace optimistic user msg and add assistant msg
        this.messages.update(msgs => {
          const updated = [...msgs];
          updated[updated.length - 1] = {
            id: response.userMessage.id,
            role: 'user',
            content: response.userMessage.content,
            createdAt: response.userMessage.createdAt
          };
          updated.push({
            id: response.assistantMessage.id,
            role: 'assistant',
            content: response.assistantMessage.content,
            createdAt: response.assistantMessage.createdAt,
            html: this.renderMarkdown(response.assistantMessage.content)
          });
          return updated;
        });
      }
    } catch {
      this.messages.update(msgs => [...msgs, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        html: '<p>Sorry, I encountered an error. Please try again.</p>'
      }]);
    } finally {
      this.loading.set(false);
      this.scrollToBottom();
    }
  }

  private renderMarkdown(content: string): string {
    if (this.markdownCache.has(content)) {
      return this.markdownCache.get(content)!;
    }
    const html = marked.parse(content, { async: false }) as string;
    this.markdownCache.set(content, html);
    return html;
  }

  private scrollToBottom() {
    setTimeout(() => {
      if (this.messagesContainer) {
        const el = this.messagesContainer.nativeElement;
        el.scrollTop = el.scrollHeight;
      }
    }, 50);
  }
}
