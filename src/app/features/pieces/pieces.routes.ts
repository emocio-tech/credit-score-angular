import { Routes } from '@angular/router';

export const PIECES_ROUTES: Routes = [
  {
    path: '',
    title: 'Pièces justificatives — Demande de crédit',
    loadComponent: () => import('./ui/pieces-page.component').then((m) => m.PiecesPageComponent),
  },
];
