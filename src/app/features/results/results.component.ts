import { Component, inject, OnInit } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ResultsStateService } from '../../core/services/results-state.service';
import { CreditScoreResult } from '../../core/services/credit-score.service';

@Component({
  selector: 'app-results',
  standalone: true,
  imports: [RouterLink, TitleCasePipe],
  templateUrl: './results.component.html',
  styleUrl: './results.component.scss',
})
export class ResultsComponent implements OnInit {
  private readonly resultsState = inject(ResultsStateService);
  private readonly router = inject(Router);

  result: CreditScoreResult | null = null;

  ngOnInit(): void {
    this.result = this.resultsState.getResult();
    if (!this.result) {
      this.router.navigate(['/credit-score']);
    }
  }

  retry(): void {
    this.resultsState.clear();
    this.router.navigate(['/credit-score']);
  }
}
