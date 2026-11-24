import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { CreditScoreService, CreditScoreRequest, CreditScoreResult } from './credit-score.service';

const mockRequest: CreditScoreRequest = {
  income: 50000,
  debt: 5000,
  employmentYears: 3,
  loanAmount: 10000,
};

const mockResponse: CreditScoreResult = {
  score: 750,
  band: 'excellent',
  recommendation: 'Excellent profile. Loan approved.',
};

describe('CreditScoreService', () => {
  let service: CreditScoreService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CreditScoreService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should POST the request and return a result', () => {
    service.calculate(mockRequest).subscribe((result) => {
      expect(result).toEqual(mockResponse);
    });

    const req = httpMock.expectOne('http://localhost:3000/api/credit-score');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(mockRequest);
    req.flush(mockResponse);
  });

  it('should propagate HTTP errors', () => {
    let errorReceived = false;

    service.calculate(mockRequest).subscribe({
      error: () => (errorReceived = true),
    });

    httpMock
      .expectOne('http://localhost:3000/api/credit-score')
      .flush('Server error', { status: 500, statusText: 'Internal Server Error' });

    expect(errorReceived).toBe(true);
  });
});
