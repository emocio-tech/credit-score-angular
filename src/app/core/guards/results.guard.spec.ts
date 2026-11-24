import { TestBed } from '@angular/core/testing';
import { Router, RouterModule } from '@angular/router';
import { resultsGuard } from './results.guard';
import { ResultsStateService } from '../services/results-state.service';

describe('resultsGuard', () => {
  let router: Router;
  let resultsState: ResultsStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
    });
    router = TestBed.inject(Router);
    resultsState = TestBed.inject(ResultsStateService);
  });

  const runGuard = () =>
    TestBed.runInInjectionContext(() =>
      resultsGuard({} as any, {} as any)
    );

  it('should allow navigation when a result exists', () => {
    resultsState.setResult({ score: 700, band: 'good', recommendation: 'OK' });
    expect(runGuard()).toBe(true);
  });

  it('should redirect to /credit-score when no result exists', () => {
    const result = runGuard();
    expect(result).not.toBe(true);
    expect((result as any).toString()).toContain('credit-score');
  });
});
