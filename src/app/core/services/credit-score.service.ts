import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface CreditScoreRequest {
  income: number;
  debt: number;
  employmentYears: number;
  loanAmount: number;
}

export interface CreditScoreResult {
  score: number;
  band: 'excellent' | 'good' | 'fair' | 'poor';
  recommendation: string;
}

@Injectable({ providedIn: 'root' })
export class CreditScoreService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/credit-score`;

  calculate(request: CreditScoreRequest): Observable<CreditScoreResult> {
    return this.http.post<CreditScoreResult>(this.apiUrl, request);
  }
}
