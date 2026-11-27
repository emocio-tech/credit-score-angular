import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Marque, étapes 1-2-3, progression et courtier (maquette Credit Score). */
@Component({
  selector: 'app-etapes-sidebar',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="marque">Credit Score</span>
    <nav aria-label="Étapes de la demande">
      <a class="etape" [class.actif]="etape() === 1" routerLink="/demande/projet" [attr.aria-current]="etape() === 1 ? 'step' : null">
        @if (etape() > 1) {
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B8A70" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>
        } @else {
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B8A70" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"></path></svg>
        }
        1. Votre projet
      </a>
      @if (etape2Accessible()) {
        <a class="etape" [class.actif]="etape() === 2" routerLink="/demande/pieces" [attr.aria-current]="etape() === 2 ? 'step' : null">
          @if (etape() > 2) { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B8A70" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg> } @else { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><path d="M14 2v6h6"></path></svg> }
          2. Pièces justificatives
        </a>
      } @else {
        <span class="etape verrouille" aria-disabled="true" title="Terminez l'étape précédente pour y accéder">
          @if (etape() > 2) { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B8A70" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg> } @else { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><path d="M14 2v6h6"></path></svg> }
          2. Pièces justificatives
        </span>
      }
      @if (etape3Accessible()) {
        <a class="etape" [class.actif]="etape() === 3" routerLink="/demande/recapitulatif" [attr.aria-current]="etape() === 3 ? 'step' : null">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 11 3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
          3. Récap et envoi
        </a>
      } @else {
        <span class="etape verrouille" aria-disabled="true" title="Terminez l'étape précédente pour y accéder">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 11 3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
          3. Récap et envoi
        </span>
      }
    </nav>
    <div class="progression">
      <div class="ligne"><span>Dossier complété</span><strong>{{ pourcentage() }} %</strong></div>
      <div
        class="piste"
        role="progressbar"
        aria-label="Dossier complété"
        aria-valuemin="0"
        aria-valuemax="100"
        [attr.aria-valuenow]="pourcentage()"
      >
        <div class="barre" [style.width.%]="pourcentage()"></div>
      </div>
    </div>
    <div class="courtier">
      <span class="petit">Votre courtier</span>
      <strong>{{ courtierNom }}</strong>
      <a href="#" (click)="$event.preventDefault()">Parler au courtier</a>
    </div>
  `,
  styles: `
    :host { box-sizing: border-box; padding: 24px 16px; background: #fff; border-right: 1px solid #e8ebef; display: flex; flex-direction: column; gap: 28px; }
    .marque { padding: 0 8px; font-size: 22px; font-weight: 700; letter-spacing: -0.01em; }
    nav { display: flex; flex-direction: column; gap: 4px; }
    .etape { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 12px; border-radius: 10px; font-weight: 600; font-size: 15px; color: #5a6472; }
    a.etape { text-decoration: none; }
    a.etape:not(.actif):hover { background: #eef1f4; }
    .etape.verrouille { color: #a3abb6; cursor: not-allowed; opacity: 0.7; }
    .etape.actif { background: #eafaf7; color: #22262b; font-weight: 700; }
    .progression { display: flex; flex-direction: column; gap: 8px; padding: 0 8px; }
    .ligne { display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; color: #5a6472; }
    .ligne strong { color: #22262b; font-weight: 700; }
    .piste { height: 8px; border-radius: 999px; background: #eef1f4; overflow: hidden; }
    .barre { height: 100%; border-radius: 999px; background: #00c49a; transition: width 160ms ease; }
    .courtier { margin-top: auto; display: flex; flex-direction: column; gap: 6px; padding: 16px; border-radius: 14px; background: #f8f9fb; }
    .petit { font-size: 13px; color: #5a6472; }
    .courtier strong { font-size: 15px; }
    .courtier a { font-size: 14px; font-weight: 600; color: #22262b; text-decoration: underline; text-decoration-color: #00c49a; text-decoration-thickness: 2px; text-underline-offset: 3px; }
    .courtier a:hover { color: #0b8a70; }
  `,
})
export class EtapesSidebarComponent {
  readonly completude = input<number>(0);
  /** Étape courante (1 = projet, 2 = pièces, 3 = récapitulatif). */
  readonly etape = input<1 | 2 | 3>(1);
  /** Étapes 2 et 3 : verrouillées (grisées, non cliquables) tant que l'étape précédente n'est pas complète. */
  readonly etape2Accessible = input(false);
  readonly etape3Accessible = input(false);
  readonly courtierNom = 'Credit agency';
  readonly pourcentage = computed(() => Math.min(100, Math.max(0, Math.round(this.completude()))));
}
