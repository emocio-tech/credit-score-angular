import { Component, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CreditScoreService } from '../../core/services/credit-score.service';
import { ResultsStateService } from '../../core/services/results-state.service';

@Component({
  selector: 'app-credit-score',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './credit-score.component.html',
  styleUrl: './credit-score.component.scss',
})
export class CreditScoreComponent {
  private readonly fb = inject(FormBuilder);
  private readonly creditScoreService = inject(CreditScoreService);
  private readonly resultsState = inject(ResultsStateService);
  private readonly router = inject(Router);

  loading = false;
  error: string | null = null;

  form = this.fb.group({
    income: [null, [Validators.required, Validators.min(0)]],
    debt: [null, [Validators.required, Validators.min(0)]],
    employmentYears: [null, [Validators.required, Validators.min(0)]],
    loanAmount: [null, [Validators.required, Validators.min(1)]],
  });

  submit(): void {
    if (this.form.invalid) return;

    this.loading = true;
    this.error = null;

    this.creditScoreService.calculate(this.form.value as any).subscribe({
      next: (result) => {
        this.resultsState.setResult(result);
        this.router.navigate(['/results']);
      },
      error: () => {
        this.error = 'Failed to calculate score. Please try again.';
        this.loading = false;
      },
    });
  }
}
