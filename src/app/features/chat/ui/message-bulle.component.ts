import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ChatMessage } from '../data-access/conversation.models';
import { PastilleAjoutComponent } from './pastille-ajout.component';

/** Bulle assistant ou utilisateur. Texte brut uniquement (interpolation, jamais innerHTML). */
@Component({
  selector: 'app-message-bulle',
  imports: [PastilleAjoutComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (message().role === 'assistant') {
      <div class="ligne assistant">
        <span class="avatar" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"></path></svg>
        </span>
        <div class="colonne">
          <p class="bulle">{{ message().contenu }}</p>
          @if (message().champsAjoutes?.length) {
            <app-pastille-ajout [champs]="message().champsAjoutes!" />
          }
        </div>
      </div>
    } @else {
      <div class="ligne utilisateur" [class.envoi]="message().statut === 'envoi'">
        <div class="colonne droite">
          <p class="bulle">{{ message().contenu }}</p>
          @if (message().statut === 'erreur') {
            <div class="echec">
              <span>Message non envoyé.</span>
              <button type="button" (click)="reessayer.emit(message())">Réessayer</button>
            </div>
          }
        </div>
      </div>
    }
  `,
  styles: `
    :host { display: block; }
    .ligne { display: flex; gap: 10px; }
    .assistant { align-items: flex-end; max-width: 80%; }
    .utilisateur { justify-content: flex-end; }
    .envoi { opacity: 0.7; }
    .avatar { flex: none; width: 28px; height: 28px; border-radius: 999px; background: #eafaf7; color: #0b8a70; display: flex; align-items: center; justify-content: center; }
    .colonne { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
    .colonne.droite { align-items: flex-end; max-width: 72%; }
    .bulle { margin: 0; padding: 12px 16px; font-size: 15px; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
    .assistant .bulle { background: #eef1f4; border-radius: 14px 14px 14px 4px; }
    .utilisateur .bulle { background: #c9f2e7; border-radius: 14px 14px 4px 14px; }
    .echec { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #c0272d; }
    .echec button { min-height: 44px; padding: 0 14px; border: 1px solid #9aa1ac; border-radius: 999px; background: #fff; font-family: inherit; font-size: 13px; font-weight: 600; color: #22262b; }
  `,
})
export class MessageBulleComponent {
  readonly message = input.required<ChatMessage>();
  readonly reessayer = output<ChatMessage>();
}
