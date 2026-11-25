import { Routes } from '@angular/router';

export const CHAT_ROUTES: Routes = [
  {
    path: 'projet',
    title: 'Votre projet — Demande de crédit',
    loadComponent: () => import('./ui/chat-page.component').then((m) => m.ChatPageComponent),
  },
];
