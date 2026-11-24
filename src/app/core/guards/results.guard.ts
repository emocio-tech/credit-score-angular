import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ResultsStateService } from '../services/results-state.service';

export const resultsGuard: CanActivateFn = () => {
  const router = inject(Router);
  const resultsState = inject(ResultsStateService);

  if (resultsState.hasResult()) {
    return true;
  }

  return router.createUrlTree(['/credit-score']);
};
