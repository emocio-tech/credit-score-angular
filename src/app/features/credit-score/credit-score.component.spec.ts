import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CreditScoreComponent } from './credit-score.component';

describe('CreditScoreComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreditScoreComponent, RouterModule.forRoot([])],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(CreditScoreComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should have an invalid form on init', () => {
    const fixture = TestBed.createComponent(CreditScoreComponent);
    expect(fixture.componentInstance.form.invalid).toBe(true);
  });

  it('should have a valid form when all fields are filled', () => {
    const fixture = TestBed.createComponent(CreditScoreComponent);
    const { form } = fixture.componentInstance;

    form.setValue({ income: 50000, debt: 5000, employmentYears: 3, loanAmount: 10000 });

    expect(form.valid).toBe(true);
  });

  it('should disable the submit button when form is invalid', () => {
    const fixture = TestBed.createComponent(CreditScoreComponent);
    fixture.detectChanges();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');
    expect(button.disabled).toBe(true);
  });
});
