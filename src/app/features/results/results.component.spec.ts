import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { ResultsComponent } from './results.component';
import { ResultsStateService } from '../../core/services/results-state.service';

describe('ResultsComponent', () => {
  let resultsState: ResultsStateService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResultsComponent, RouterModule.forRoot([])],
    }).compileComponents();

    resultsState = TestBed.inject(ResultsStateService);
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(ResultsComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should display the score when a result exists', () => {
    resultsState.setResult({ score: 780, band: 'excellent', recommendation: 'Approved' });

    const fixture = TestBed.createComponent(ResultsComponent);
    fixture.detectChanges();

    const scoreEl: HTMLElement = fixture.nativeElement.querySelector('.results__score-value');
    expect(scoreEl.textContent?.trim()).toBe('780');
  });

  it('should display the band label', () => {
    resultsState.setResult({ score: 780, band: 'excellent', recommendation: 'Approved' });

    const fixture = TestBed.createComponent(ResultsComponent);
    fixture.detectChanges();

    const bandEl: HTMLElement = fixture.nativeElement.querySelector('.results__score-band');
    expect(bandEl.textContent?.trim().toLowerCase()).toBe('excellent');
  });

  it('should display the recommendation text', () => {
    resultsState.setResult({ score: 780, band: 'excellent', recommendation: 'Approved' });

    const fixture = TestBed.createComponent(ResultsComponent);
    fixture.detectChanges();

    const rec: HTMLElement = fixture.nativeElement.querySelector('.results__recommendation');
    expect(rec.textContent).toContain('Approved');
  });
});
