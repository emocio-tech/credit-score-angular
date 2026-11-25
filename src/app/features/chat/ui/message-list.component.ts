import { ChangeDetectionStrategy, Component, ElementRef, effect, input, output, viewChild } from '@angular/core';
import { ChatMessage } from '../data-access/conversation.models';
import { EcritIndicatorComponent } from './ecrit-indicator.component';
import { MessageBulleComponent } from './message-bulle.component';
import { ReponsesRapidesComponent } from './reponses-rapides.component';

/** Fil de messages : défilement automatique, annonces aria-live. */
@Component({
  selector: 'app-message-list',
  imports: [MessageBulleComponent, ReponsesRapidesComponent, EcritIndicatorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #fil class="fil" role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation">
      @for (m of messages(); track m.id) {
        <app-message-bulle [message]="m" (reessayer)="reessayer.emit($event)" />
      }
      @if (enCours()) {
        <app-ecrit-indicator />
      }
      @if (suggestions().length > 0) {
        <div class="suggestions">
          <app-reponses-rapides [suggestions]="suggestions()" [desactive]="enCours()" (choisir)="choisir.emit($event)" />
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .fil { display: flex; flex-direction: column; gap: 18px; padding: 24px; max-height: 60vh; min-height: 240px; overflow-y: auto; }
    .suggestions { padding-left: 38px; }
  `,
})
export class MessageListComponent {
  readonly messages = input.required<ChatMessage[]>();
  readonly suggestions = input<string[]>([]);
  readonly enCours = input(false);
  readonly choisir = output<string>();
  readonly reessayer = output<ChatMessage>();

  private readonly fil = viewChild<ElementRef<HTMLElement>>('fil');

  constructor() {
    effect(() => {
      this.messages();
      this.enCours();
      this.suggestions();
      setTimeout(() => {
        const el = this.fil()?.nativeElement;
        if (el) el.scrollTop = el.scrollHeight;
      });
    });
  }
}
