import { Injectable, signal } from '@angular/core';
import { CreditScoreResult } from './credit-score.service';

@Injectable({ providedIn: 'root' })
export class ResultsStateService {
  private readonly result = signal<CreditScoreResult | null>(null);

  setResult(result: CreditScoreResult): void {
    this.result.set(result);
  }

  getResult(): CreditScoreResult | null {
    return this.result();
  }

  hasResult(): boolean {
    return this.result() !== null;
  }

  clear(): void {
    this.result.set(null);
  }
}
