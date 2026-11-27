import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ChatStore } from '../data-access/conversation.store';
import { DossierPanelComponent } from './dossier-panel.component';
import { EtapesSidebarComponent } from './etapes-sidebar.component';
import { MentionIaComponent } from './mention-ia.component';
import { MessageListComponent } from './message-list.component';
import { SaisieComponent } from './saisie.component';

/** Étape 1 du parcours : « Votre projet » (chat avec l'assistant). */
@Component({
  selector: 'app-chat-page',
  imports: [
    DatePipe,
    EtapesSidebarComponent,
    MessageListComponent,
    SaisieComponent,
    DossierPanelComponent,
    MentionIaComponent,
  ],
  providers: [ChatStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="coque">
      <app-etapes-sidebar class="lateral" [completude]="store.completude() ?? 0" [etape2Accessible]="store.termine()" />

      <main>
        <div class="barre-haute">
          <nav aria-label="Fil d'Ariane">
            Demande de crédit / <span class="courant">1. Votre projet</span>
          </nav>
          @if (store.dernierEnregistrement(); as heure) {
            <span class="brouillon">Brouillon enregistré à {{ heure | date: 'HH:mm' }}</span>
          }
        </div>

        <div class="colonnes">
          <section class="carte" aria-label="Conversation avec l'assistant crédit">
            <div class="entete">
              <div class="identite">
                <span class="icone" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"></path><path d="M19 17v4"></path><path d="M17 19h4"></path></svg>
                </span>
                <div class="textes">
                  <h1>1.1 Assistant crédit</h1>
                  <span>Décrivez votre projet, je prépare le dossier pour votre courtier.</span>
                </div>
              </div>
              <span class="badge-ia"><span class="point" aria-hidden="true"></span>Réponses générées par IA</span>
            </div>

            <app-message-list
              [messages]="store.messages()"
              [suggestions]="store.suggestions()"
              [enCours]="store.enCours()"
              (choisir)="store.envoyer($event)"
              (reessayer)="store.reessayer($event)"
            />

            @if (store.erreur(); as message) {
              <p class="erreur" role="alert">{{ message }}</p>
            }

            <app-saisie [desactive]="store.enCours()" (envoyer)="store.envoyer($event)" />
          </section>

          <aside aria-label="Votre dossier en cours">
            @if (store.dossier(); as dossier) {
              <app-dossier-panel [dossier]="dossier" [termine]="store.termine()" />
            }
            <app-mention-ia />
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
    .colonnes { display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start; }
    .carte { flex: 999 1 520px; min-width: 0; background: #fff; border: 1px solid #e8ebef; border-radius: 14px; box-shadow: 0 1px 2px rgba(34, 38, 43, 0.04), 0 4px 12px rgba(34, 38, 43, 0.05); display: flex; flex-direction: column; overflow: hidden; }
    .entete { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 20px 24px; border-bottom: 1px solid #e8ebef; }
    .identite { display: flex; align-items: center; gap: 12px; }
    .icone { width: 40px; height: 40px; border-radius: 999px; background: #eafaf7; color: #0b8a70; display: flex; align-items: center; justify-content: center; }
    .textes { display: flex; flex-direction: column; gap: 2px; }
    h1 { margin: 0; font-size: 24px; font-weight: 700; line-height: 1.15; }
    .textes span { font-size: 14px; color: #5a6472; }
    .badge-ia { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 999px; background: #f3f0fb; font-size: 13px; font-weight: 600; }
    .point { width: 8px; height: 8px; border-radius: 999px; background: #7b61c9; }
    .erreur { margin: 0; padding: 10px 24px; background: #feeeee; color: #a02126; font-size: 14px; font-weight: 600; }
    aside { flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; gap: 16px; }
    @media (max-width: 600px) { main { padding: 20px 16px 32px; } }
  `,
})
export class ChatPageComponent implements OnInit {
  protected readonly store = inject(ChatStore);

  ngOnInit(): void {
    void this.store.init();
  }
}
