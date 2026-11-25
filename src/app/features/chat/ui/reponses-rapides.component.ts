import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-reponses-rapides',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="group" aria-label="Réponses rapides" class="groupe">
      @for (s of suggestions(); track s) {
        <button type="button" class="chip" [disabled]="desactive()" (click)="choisir.emit(s)">{{ s }}</button>
      }
    </div>
  `,
  styles: `
    .groupe { display: flex; flex-wrap: wrap; gap: 8px; }
    .chip { min-height: 44px; padding: 0 18px; border: 1px solid #9aa1ac; border-radius: 999px; background: #fff; font-family: inherit; font-size: 14px; font-weight: 600; color: #22262b; transition: background 160ms ease; }
    .chip:hover:not(:disabled) { background: #eef1f4; }
    .chip:disabled { opacity: 0.5; cursor: not-allowed; }
    .chip:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(0, 196, 154, 0.35); }
  `,
})
export class ReponsesRapidesComponent {
  readonly suggestions = input.required<string[]>();
  readonly desactive = input(false);
  readonly choisir = output<string>();
}
