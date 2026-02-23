import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent)
      }
    ]
  },
  {
    path: 'admin',
    loadComponent: () => import('./layout/admin-layout/admin-layout.component').then(m => m.AdminLayoutComponent),
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'events',
        loadComponent: () => import('./features/events/event-list/event-list.component').then(m => m.EventListComponent),
        pathMatch: 'full'
      },
      {
        path: 'events/add',
        loadComponent: () => import('./features/events/event-form/event-form.component').then(m => m.EventFormComponent)
      },
      {
        path: 'events/:id',
        loadComponent: () => import('./features/events/event-detail/event-detail.component').then(m => m.EventDetailComponent)
      },
      {
        path: 'events/:id/edit',
        loadComponent: () => import('./features/events/event-form/event-form.component').then(m => m.EventFormComponent)
      },
      {
        path: 'invitations',
        loadComponent: () => import('./features/invitations/my-invitations.component').then(m => m.MyInvitationsComponent)
      },
      {
        path: 'sync',
        loadComponent: () => import('./features/sync/sync.component').then(m => m.SyncComponent)
      }
    ]
  },
  { path: '', redirectTo: 'auth/login', pathMatch: 'full' },
  { path: '**', redirectTo: 'auth/login' }
];
