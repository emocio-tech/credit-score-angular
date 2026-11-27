import { Routes } from '@angular/router';

export const RECAP_ROUTES: Routes = [
  {
    path: '',
    title: 'Récapitulatif et envoi — Demande de crédit',
    loadComponent: () => import('./ui/recap-page.component').then((m) => m.RecapPageComponent),
  },
];
