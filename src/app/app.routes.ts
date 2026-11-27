import { Routes } from '@angular/router';
import { piecesCompletesGuard, projetCompletGuard } from './core/guards/etapes.guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'demande/projet' },
  {
    path: 'demande/pieces',
    canActivate: [projetCompletGuard],
    loadChildren: () => import('./features/pieces/pieces.routes').then((m) => m.PIECES_ROUTES),
  },
  {
    path: 'demande/recapitulatif',
    canActivate: [piecesCompletesGuard],
    loadChildren: () => import('./features/recap/recap.routes').then((m) => m.RECAP_ROUTES),
  },
  {
    path: 'demande',
    loadChildren: () => import('./features/chat/chat.routes').then((m) => m.CHAT_ROUTES),
  },
  {
    path: '**',
    redirectTo: 'demande/projet',
  },
];
