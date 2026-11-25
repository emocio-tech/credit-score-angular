import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { libelleChamp } from '../data-access/libelles';

/** « Ajouté au dossier : Montant, Durée » */
@Component({
  selector: 'app-pastille-ajout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="pastille">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0b8a70" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>
      Ajouté au dossier : {{ texte() }}
    </span>
  `,
  styles: `
    .pastille { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 999px; background: #eafaf7; font-size: 13px; font-weight: 600; }
  `,
})
export class PastilleAjoutComponent {
  readonly champs = input.required<string[]>();
  readonly texte = computed(() => this.champs().map(libelleChamp).join(', '));
}
