import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LIBELLES_STATUT } from '../data-access/libelles';
import { FichierDepose, PieceAffichee } from '../data-access/pieces.models';

/** Une ligne de « Pièces demandées » (maquette Emocio) : libellé, statut, « Ajouter », fichiers. */
@Component({
  selector: 'app-piece-ligne',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rangee">
      <span class="icone" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><path d="M14 2v6h6"></path></svg>
      </span>
      <div class="textes">
        <span class="libelle">{{ piece().libelle }}</span>
        <span class="detail">{{ detail() }}</span>
      </div>
      <span [class]="'badge ' + classeStatut()" role="status">
        @if (classeStatut() !== 'ATTENDU') {
          <span class="point" aria-hidden="true"></span>
        }
        {{ libelleStatut() }}
      </span>
      @if (peutAjouter()) {
        <button type="button" class="ajouter" [disabled]="maxAtteint()" (click)="champ.click()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"></path><path d="M5 12h14"></path></svg>
          Ajouter<span class="sr"> : {{ piece().libelle }}</span>
        </button>
      }
      <input #champ class="cache" type="file" accept="application/pdf,image/jpeg,image/png" tabindex="-1" aria-hidden="true" (change)="choisir(champ)" />
    </div>
    @if (piece().fichiers.length) {
      <ul class="puces">
        @for (f of piece().fichiers; track f.id) {
          <li class="puce">
            <span class="nom">{{ f.nom }}</span>
            <button type="button" class="retirer" [attr.aria-label]="'Retirer ' + f.nom" (click)="retirer.emit(f)">×</button>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 12px; padding: 16px 20px; border-bottom: 1px solid #e8ebef; }
    :host(:last-child) { border-bottom: none; }
    .rangee { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; }
    .icone { flex: none; width: 40px; height: 40px; border-radius: 10px; background: #eef1f4; color: #3a4150; display: flex; align-items: center; justify-content: center; }
    .textes { flex: 1 1 220px; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .libelle { font-weight: 700; font-size: 16px; }
    .detail { font-size: 14px; color: #5a6472; }
    .badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 999px; font-size: 13px; font-weight: 700; background: #eef1f4; }
    .point { width: 8px; height: 8px; border-radius: 999px; }
    .VALIDE { background: #eafaf7; } .VALIDE .point { background: #00c49a; }
    .REFUSE { background: #feeeee; } .REFUSE .point { background: #f4364c; }
    .RECU { background: #fff9f3; } .RECU .point { background: #f7941d; }
    .analyse { background: #ecfbfe; } .analyse .point { background: #7b61c9; }
    .ajouter { display: flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 18px; border: 1px solid #9aa1ac; border-radius: 999px; background: #fff; font-family: inherit; font-size: 14px; font-weight: 700; color: #22262b; cursor: pointer; transition: background 160ms ease; }
    .ajouter:hover { background: #eef1f4; }
    .ajouter:disabled { opacity: 0.45; cursor: not-allowed; background: #eef1f4; }
    .ajouter.principal { border: none; background: #00c49a; }
    .ajouter.principal:hover { background: #00a582; }
    .ajouter:focus-visible, .retirer:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(0, 196, 154, 0.35); }
    .cache { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .puces { margin: 0; padding: 0 0 0 54px; list-style: none; display: flex; flex-wrap: wrap; gap: 6px; }
    .puce { display: inline-flex; align-items: center; gap: 4px; padding: 3px 4px 3px 10px; border-radius: 6px; background: #eef1f4; font-size: 12px; font-weight: 600; max-width: 100%; }
    .nom { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .retirer { flex: none; width: 22px; height: 22px; border: none; border-radius: 999px; background: transparent; font-family: inherit; font-size: 16px; line-height: 1; color: #3a4150; cursor: pointer; }
    .retirer:hover { background: rgba(34, 38, 43, 0.1); }
    @media (max-width: 600px) { .puces { padding-left: 0; } }
  `,
})
export class PieceLigneComponent {
  readonly piece = input.required<PieceAffichee>();
  /** Appel d'envoi en cours pour cette ligne : « Analyse en cours ». */
  readonly analyse = input(false);
  readonly ajouter = output<File>();
  readonly retirer = output<FichierDepose>();

  protected readonly classeStatut = computed(() => (this.analyse() ? 'analyse' : this.piece().statut));
  protected readonly libelleStatut = computed(() => (this.analyse() ? 'Analyse en cours' : LIBELLES_STATUT[this.piece().statut]));
  protected readonly peutAjouter = computed(() => !this.analyse() && this.piece().statut !== 'VALIDE');

  /** Nombre maximal de fichiers attendus atteint : « Ajouter » est grisé. */
  protected readonly maxAtteint = computed(() => this.piece().fichiers.length >= this.piece().nombreAttendu);

  protected readonly detail = computed(() => {
    const p = this.piece();
    const parties: string[] = [];
    parties.push(
      p.nombreAttendu > 1
        ? `${p.fichiers.length} / ${p.nombreAttendu} reçus`
        : `${p.fichiers.length} fichier${p.fichiers.length > 1 ? 's' : ''}`,
    );
    if (!p.obligatoire) parties.push('facultatif');
    return parties.join(' · ');
  });

  protected choisir(champ: HTMLInputElement): void {
    const fichier = champ.files?.[0];
    champ.value = '';
    if (fichier) this.ajouter.emit(fichier);
  }
}
