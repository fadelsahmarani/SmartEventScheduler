# SmartEventScheduler

A full-stack event scheduling application with AI assistant, Google Calendar sync, and real-time collaboration.

## Tech Stack

- **Backend:** .NET 8 (Clean Architecture with CQRS/MediatR)
- **Frontend:** Angular 17 (Standalone components, Signals, Tailwind CSS)
- **Database:** PostgreSQL 16
- **Background Jobs:** Hangfire
- **AI Assistant:** Google Gemini 2.5 Flash
- **Integrations:** Google Calendar, Microsoft Graph
- **UI:** PrimeNG, FullCalendar, Leaflet Maps

## Architecture

```
src/
├── SmartEventScheduler.Domain           # Entities, Enums, Value Objects
├── SmartEventScheduler.Application      # CQRS Commands/Queries, Interfaces, DTOs
├── SmartEventScheduler.Infrastructure   # EF Core, External Services, Jobs
├── SmartEventScheduler.WebApi           # Controllers, Middleware, Program.cs
└── SmartEventScheduler.Client           # Angular 17 SPA
```

## Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js 18+](https://nodejs.org/) and npm
- [Docker](https://www.docker.com/) (for PostgreSQL)
- [Angular CLI](https://angular.io/cli) (`npm install -g @angular/cli`)

## Getting Started

### 1. Start the Database

```bash
docker compose up eventscheduler-db -d
```

This starts PostgreSQL on port **5433**.

### 2. Configure the API

Copy the template config and fill in your secrets:

```bash
cd src/SmartEventScheduler.WebApi
cp appsettings.origin.json appsettings.json
```

Edit `appsettings.json` and set the required values:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5433;Database=smarteventscheduler;Username=postgres;Password=postgres123"
  },
  "Jwt": {
    "Secret": "<your-secret-key-min-32-chars>"
  },
  "Gemini": {
    "ApiKey": "<your-google-ai-studio-api-key>"
  },
  "Encryption": {
    "Key": "<your-encryption-key-min-32-chars>"
  }
}
```

| Key | Required | Description |
|-----|----------|-------------|
| `Jwt:Secret` | Yes | JWT signing key (min 32 characters) |
| `Gemini:ApiKey` | Yes | Get from [Google AI Studio](https://aistudio.google.com/apikey) |
| `Encryption:Key` | Yes | AES256 key for encrypting OAuth tokens (min 32 characters) |
| `GoogleCalendar:ClientId` | No | Google OAuth Client ID for calendar sync |
| `GoogleCalendar:ClientSecret` | No | Google OAuth Client Secret |
| `MicrosoftGraph:ClientId` | No | Azure AD Client ID for Teams integration |
| `MicrosoftGraph:ClientSecret` | No | Azure AD Client Secret |
| `MicrosoftGraph:TenantId` | No | Azure AD Tenant ID |

### 3. Run the API

```bash
cd src/SmartEventScheduler.WebApi
dotnet run
```

The API starts at **http://localhost:5100**. Swagger is available at http://localhost:5100/swagger.

The database is automatically created and seeded on first run.

### 4. Run the Angular Client

```bash
cd src/SmartEventScheduler.Client
npm install
ng serve
```

The client starts at **http://localhost:4200**.

### 5. Open the App

Go to **http://localhost:4200** and register a new account.

## Running with Docker Compose (Full Stack)

To run everything in containers:

```bash
docker compose up --build
```

This starts:
- **PostgreSQL** on port 5433
- **API** on port 5100
- **Client** on port 4201

Access the app at **http://localhost:4201**.

Set environment variables for secrets:

```bash
export JWT_SECRET="your-secret-key"
export GEMINI_API_KEY="your-gemini-key"
export ENCRYPTION_KEY="your-encryption-key"
export GOOGLE_CLIENT_ID="your-google-client-id"
export GOOGLE_CLIENT_SECRET="your-google-client-secret"
docker compose up --build
```

## Features

- **Event Management** — Create, edit, delete, and search events
- **Google Calendar Sync** — Two-way sync with Google Calendar and Google Meet links
- **Chronos AI Assistant** — Chat-based scheduling powered by Gemini with tool calling
- **Invitations & RSVP** — Invite users to events and track responses
- **Calendar View** — Interactive calendar with FullCalendar
- **Dashboard** — Overview of upcoming events and stats
- **Notifications** — Pending invitation alerts
- **User Authentication** — JWT-based auth with role support

## Google Calendar Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project and enable the **Google Calendar API**
3. Configure OAuth consent screen (add test users)
4. Create OAuth 2.0 credentials (Web application)
5. Add redirect URI: `http://localhost:5100/api/oauth/google/callback`
6. Add the Client ID and Secret to `appsettings.json`

## API Documentation

Swagger UI is available in development mode at:

```
http://localhost:5100/swagger
```

## Hangfire Dashboard

Background job dashboard (development only):

```
http://localhost:5100/hangfire
```

## Future Work

- **Multi-Language Support (i18n)** — Add internationalization with Angular's i18n or ngx-translate to support Arabic, French, and other languages with RTL layout support
- **Configurable AI Provider** — Allow users to choose their preferred LLM (Gemini, OpenAI, Claude, Ollama) through a settings page, with a provider-agnostic AI service layer
- **Universal Calendar Sync** — Extend sync beyond Google and Teams to support Apple Calendar (CalDAV), Outlook.com, Yahoo Calendar, and any CalDAV/iCal-compatible service
- **Built-in Video/Voice Meetings** — Integrate WebRTC-based video and voice calling directly within the app, removing the dependency on external meeting providers
- **Mobile App** — Build a companion mobile app using Ionic or .NET MAUI for on-the-go scheduling with push notifications
- **Recurring Events** — Support for daily, weekly, monthly, and custom recurrence patterns
- **Email Notifications** — Send email reminders and invitation notifications via SMTP or SendGrid
- **Calendar Sharing** — Allow users to share their calendar with others via public/private links
- **Analytics Dashboard** — Provide insights on meeting patterns, busiest days, and time allocation
