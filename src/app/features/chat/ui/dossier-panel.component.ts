import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Dossier } from '../data-access/conversation.models';
import {
  LIBELLES_CHAMPS,
  LIBELLES_SOUS_TYPE_CONSO,
  LIBELLES_TYPE_CREDIT,
  formaterDuree,
  formaterEuro,
} from '../data-access/libelles';

interface Ligne {
  libelle: string;
  valeur: string | null;
  estime?: boolean;
}

/** « Votre dossier » : affiche ce que renvoie l'API, ne calcule rien. */
@Component({
  selector: 'app-dossier-panel',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="carte">
      <div class="titre">
        <h2>1.2 Votre dossier</h2>
        <span>Rempli au fil de la conversation.</span>
      </div>
      <dl>
        @for (l of lignes(); track l.libelle) {
          <div class="ligne">
            <dt>{{ l.libelle }}</dt>
            <dd>
              @if (l.valeur === null) {
                <span class="attente">À préciser</span>
              } @else {
                @if (l.estime) {
                  <span class="estime">estimé</span>
                }
                {{ l.valeur }}
              }
            </dd>
          </div>
        }
      </dl>
      @if (termine()) {
        <a class="continuer" routerLink="/demande/pieces">
          Continuer vers les pièces
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
        </a>
      } @else {
        <button type="button" class="continuer" disabled>
          Continuer vers les pièces
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
        </button>
      }
    </div>
  `,
  styles: `
    .carte { background: #fff; border: 1px solid #e8ebef; border-radius: 14px; box-shadow: 0 1px 2px rgba(34, 38, 43, 0.04), 0 4px 12px rgba(34, 38, 43, 0.05); padding: 20px; display: flex; flex-direction: column; gap: 14px; }
    .titre { display: flex; flex-direction: column; gap: 4px; }
    h2 { margin: 0; font-size: 20px; font-weight: 700; }
    .titre span { font-size: 14px; color: #5a6472; }
    dl { margin: 0; display: flex; flex-direction: column; }
    .ligne { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid #e8ebef; }
    .ligne:last-child { border-bottom: none; }
    dt { font-size: 14px; color: #5a6472; }
    dd { margin: 0; display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; text-align: right; }
    .estime { padding: 2px 8px; border-radius: 999px; background: #ecfbfe; font-size: 12px; font-weight: 600; }
    .attente { padding: 2px 10px; border-radius: 999px; background: #eef1f4; font-size: 13px; font-weight: 600; }
    .continuer { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; border: none; border-radius: 999px; background: #00c49a; text-decoration: none; font-family: inherit; font-weight: 700; font-size: 15px; color: #22262b; transition: background 160ms ease; }
    a.continuer:hover { background: #00a582; text-decoration: none; }
    button.continuer:disabled { opacity: 0.5; cursor: not-allowed; }
    .continuer:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(0, 196, 154, 0.35); }
  `,
})
export class DossierPanelComponent {
  readonly dossier = input.required<Dossier>();
  readonly termine = input(false);

  protected readonly lignes = computed<Ligne[]>(() => {
    const d = this.dossier();
    const euro = (v: number | null | undefined) => (v == null ? null : formaterEuro(v));
    const lignes: Ligne[] = [
      {
        libelle: LIBELLES_CHAMPS['type_credit'],
        valeur: d.type_credit ? (LIBELLES_TYPE_CREDIT[d.type_credit] ?? d.type_credit) : null,
      },
    ];
    if (d.type_credit === 'immobilier') {
      lignes.push(
        { libelle: LIBELLES_CHAMPS['prix_bien'], valeur: euro(d.prix_bien) },
        { libelle: LIBELLES_CHAMPS['apport'], valeur: euro(d.apport) },
        { libelle: 'Frais de notaire', valeur: euro(d.frais_notaire_estimes), estime: true },
        { libelle: 'Besoin de financement', valeur: euro(d.besoin_financement) },
      );
    } else {
      if (d.type_credit === 'consommation') {
        lignes.push({
          libelle: LIBELLES_CHAMPS['sous_type_conso'],
          valeur: d.sous_type_conso ? (LIBELLES_SOUS_TYPE_CONSO[d.sous_type_conso] ?? d.sous_type_conso) : null,
        });
      }
      if (d.montant_vehicule != null) {
        lignes.push({ libelle: LIBELLES_CHAMPS['montant_vehicule'], valeur: euro(d.montant_vehicule) });
      }
      // Crédit auto : le backend renvoie le besoin de financement sans `montant_souhaite`.
      lignes.push({ libelle: LIBELLES_CHAMPS['montant_souhaite'], valeur: euro(d.montant_souhaite ?? d.besoin_financement) });
    }
    lignes.push(
      { libelle: LIBELLES_CHAMPS['nb_emprunteurs'], valeur: d.nb_emprunteurs == null ? null : String(d.nb_emprunteurs) },
      { libelle: LIBELLES_CHAMPS['revenus_nets_mensuels'], valeur: euro(d.revenus_nets_mensuels) },
      {
        libelle: LIBELLES_CHAMPS['credits_en_cours_mensuels'],
        valeur: d.credits_en_cours_mensuels === 0 ? 'Aucun' : euro(d.credits_en_cours_mensuels),
      },
      { libelle: 'Durée souhaitée', valeur: d.duree_mois == null ? null : formaterDuree(d.duree_mois) },
    );
    return lignes;
  });
}
