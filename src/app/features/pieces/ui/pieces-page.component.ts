import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConversationStorage } from '../../chat/data-access/conversation-storage';
import { LIBELLES_TYPE_CREDIT } from '../../chat/data-access/libelles';
import { EtapesSidebarComponent } from '../../chat/ui/etapes-sidebar.component';
import { PiecesStore } from '../data-access/pieces.store';
import { ControleIaComponent } from './controle-ia.component';
import { PieceLigneComponent } from './piece-ligne.component';

/** Étape 2 du parcours : « Pièces justificatives ». */
@Component({
  selector: 'app-pieces-page',
  imports: [DatePipe, RouterLink, EtapesSidebarComponent, PieceLigneComponent, ControleIaComponent],
  providers: [PiecesStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="coque">
      <app-etapes-sidebar class="lateral" [etape]="2" [completude]="store.pourcentage()" />

      <main>
        <div class="barre-haute">
          <nav aria-label="Fil d'Ariane">
            Demande de crédit / <span class="courant">2. Pièces justificatives</span>
          </nav>
          @if (store.dernierEnregistrement(); as heure) {
            <span class="brouillon">Brouillon enregistré à {{ heure | date: 'HH:mm' }}</span>
          }
        </div>

        <div class="titre">
          <div class="textes">
            <h1>Pièces justificatives</h1>
            <p>{{ sousTitre() }}</p>
          </div>
          <span class="compteur"><strong>{{ store.deposees() }} / {{ store.attendues() }}</strong> pièces déposées</span>
        </div>

        @if (store.erreur(); as message) {
          <p class="erreur" role="alert">{{ message }}</p>
        }

          <div class="colonnes">
            <section class="liste" aria-labelledby="list-h">
              <h2 id="list-h">2.1 Pièces demandées</h2>
              <div class="carte">
                @for (piece of store.pieces(); track piece.code) {
                  <app-piece-ligne
                    [piece]="piece"
                    [analyse]="store.envois().includes(piece.code)"
                    (ajouter)="store.deposer(piece, $event)"
                    (retirer)="store.retirer(piece, $event)"
                  />
                } @empty {
                  <p class="attente">{{ store.chargement() ? 'Chargement des pièces…' : 'Aucune pièce à fournir pour le moment.' }}</p>
                }
              </div>
            </section>

            <aside aria-label="Confidentialité et suite">
              <div class="confidentialite">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3a4150" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                <p>
                  Documents chiffrés, partagés uniquement avec votre courtier, conservés [durée de conservation].
                  L'IA vérifie le type de document ; votre courtier valide le dossier.
                </p>
              </div>

              <app-controle-ia [points]="store.pointsControle()" />

              @if (store.pret()) {
                <a class="principal" routerLink="/demande/recapitulatif">
                  Voir le récapitulatif
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
                </a>
              } @else {
                <button type="button" class="principal" disabled>
                  Voir le récapitulatif
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
                </button>
              }
            </aside>
          </div>
      </main>
    </div>
  `,
  styles: `
    :host { display: block; min-height: 100vh; font-family: 'Quicksand', 'Trebuchet MS', 'Segoe UI', sans-serif; font-weight: 500; color: #22262b; background: #f8f9fb; }
    .coque { min-height: 100vh; display: flex; flex-wrap: wrap; align-items: stretch; }
    .lateral { flex: 1 1 240px; min-width: 0; }
    main { flex: 999 1 560px; min-width: 0; box-sizing: border-box; padding: 28px 32px 40px; display: flex; flex-direction: column; gap: 24px; }
    .barre-haute { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
    nav { font-size: 14px; color: #5a6472; }
    .courant { color: #22262b; font-weight: 600; }
    .brouillon { font-size: 13px; color: #5a6472; }
    .titre { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; }
    .textes { display: flex; flex-direction: column; gap: 6px; }
    h1 { margin: 0; font-size: 30px; font-weight: 700; line-height: 1.15; }
    .textes p { margin: 0; font-size: 15px; color: #5a6472; }
    .compteur { font-size: 15px; color: #5a6472; }
    .compteur strong { color: #22262b; }
    .erreur { margin: 0; padding: 10px 16px; border-radius: 10px; background: #feeeee; color: #a02126; font-size: 14px; font-weight: 600; }
    .colonnes { display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start; }
    .liste { flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 12px; }
    h2 { margin: 0; font-size: 20px; font-weight: 700; }
    .carte { display: flex; flex-direction: column; background: #fff; border: 1px solid #e8ebef; border-radius: 14px; box-shadow: 0 1px 2px rgba(34, 38, 43, 0.04), 0 4px 12px rgba(34, 38, 43, 0.05); }
    .attente { margin: 0; padding: 20px; font-size: 14px; color: #5a6472; }
    aside { flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; gap: 16px; }
    .confidentialite { display: flex; gap: 12px; align-items: flex-start; padding: 16px; background: #eef1f4; border-radius: 14px; }
    .confidentialite svg { flex: none; }
    .confidentialite p { margin: 0; font-size: 14px; line-height: 1.55; color: #3a4150; }
    .principal { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 0 24px; border: none; border-radius: 999px; background: #00c49a; text-decoration: none; font-family: inherit; font-weight: 700; font-size: 15px; color: #22262b; transition: background 160ms ease; }
    a.principal:hover { background: #00a582; }
    button.principal:disabled { opacity: 0.5; cursor: not-allowed; }
    .principal:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(0, 196, 154, 0.35); }
    @media (max-width: 600px) { main { padding: 20px 16px 32px; } }
  `,
})
export class PiecesPageComponent implements OnInit {
  protected readonly store = inject(PiecesStore);
  private readonly chat = inject(ConversationStorage);

  /** Rappel du projet saisi dans le chat (état déjà conservé par l'étape 1). */
  protected readonly sousTitre = computed(() => {
    const type = this.chat.lireEtat()?.dossier?.type_credit;
    return type
      ? `Liste établie d'après votre projet : crédit ${(LIBELLES_TYPE_CREDIT[type] ?? type).toLowerCase()}.`
      : "Liste établie d'après votre projet.";
  });

  ngOnInit(): void {
    void this.store.init();
  }
}
