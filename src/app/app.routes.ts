import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'credit-score',
    loadComponent: () =>
      import('./features/credit-score/credit-score.component').then(
        (m) => m.CreditScoreComponent
      ),
  },
  {
    path: 'results',
    loadComponent: () =>
      import('./features/results/results.component').then(
        (m) => m.ResultsComponent
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
