import { TestBed } from '@angular/core/testing';
import { ResultsStateService } from './results-state.service';
import { CreditScoreResult } from './credit-score.service';

const mockResult: CreditScoreResult = {
  score: 720,
  band: 'good',
  recommendation: 'Your profile is solid. Loan likely approved.',
};

describe('ResultsStateService', () => {
  let service: ResultsStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ResultsStateService);
  });

  it('should start with no result', () => {
    expect(service.hasResult()).toBe(false);
    expect(service.getResult()).toBeNull();
  });

  it('should store a result', () => {
    service.setResult(mockResult);
    expect(service.hasResult()).toBe(true);
    expect(service.getResult()).toEqual(mockResult);
  });

  it('should clear the result', () => {
    service.setResult(mockResult);
    service.clear();
    expect(service.hasResult()).toBe(false);
    expect(service.getResult()).toBeNull();
  });
});
