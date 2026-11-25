import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, input, output, signal, viewChild } from '@angular/core';

export const LONGUEUR_MAX_MESSAGE = 2000;

/** Zone de saisie : Entrée envoie, Maj+Entrée ajoute une ligne (1 à 4 lignes). */
@Component({
  selector: 'app-saisie',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form (submit)="soumettre($event)">
      <label for="reply-e">Votre réponse</label>
      <div class="rangee">
        <button type="button" class="rond" aria-label="Joindre un document" title="Bientôt disponible" disabled>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>
        </button>
        <textarea
          #champ
          id="reply-e"
          rows="1"
          [maxLength]="max"
          [disabled]="desactive()"
          [value]="texte()"
          placeholder="Ex. : un crédit auto de 210 € par mois jusqu'en 2028"
          (input)="surSaisie($event)"
          (keydown.enter)="surEntree($event)"
        ></textarea>
        <button type="submit" class="envoyer" [disabled]="!peutEnvoyer()">
          Envoyer
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"></path><path d="M22 2 15 22 11 13 2 9 22 2z"></path></svg>
        </button>
      </div>
    </form>
  `,
  styles: `
    form { display: flex; flex-direction: column; gap: 8px; padding: 18px 24px 22px; border-top: 1px solid #e8ebef; }
    label { font-size: 13px; font-weight: 700; color: #3a4150; }
    .rangee { display: flex; gap: 10px; align-items: flex-end; }
    .rond { flex: none; width: 48px; height: 48px; border: 1px solid #9aa1ac; border-radius: 999px; background: #fff; color: #3a4150; display: flex; align-items: center; justify-content: center; }
    .rond:disabled { opacity: 0.5; cursor: not-allowed; }
    textarea { flex: 1 1 auto; min-width: 0; min-height: 48px; max-height: 120px; box-sizing: border-box; padding: 13px 16px; border: 1px solid #9aa1ac; border-radius: 10px; background: #fff; font-family: inherit; font-size: 15px; font-weight: 500; line-height: 20px; color: #22262b; resize: none; }
    textarea:focus-visible { outline: none; border-color: #00c49a; box-shadow: 0 0 0 3px rgba(0, 196, 154, 0.35); }
    textarea:disabled { background: #f8f9fb; }
    .envoyer { flex: none; display: flex; align-items: center; gap: 8px; height: 48px; padding: 0 22px; border: none; border-radius: 999px; background: #00c49a; font-family: inherit; font-size: 15px; font-weight: 700; color: #22262b; transition: background 160ms ease; }
    .envoyer:hover:not(:disabled) { background: #00a582; }
    .envoyer:disabled { opacity: 0.5; cursor: not-allowed; }
    .envoyer:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(0, 196, 154, 0.35); }
  `,
})
export class SaisieComponent {
  readonly desactive = input(false);
  readonly envoyer = output<string>();

  protected readonly max = LONGUEUR_MAX_MESSAGE;
  protected readonly texte = signal('');
  protected readonly peutEnvoyer = computed(() => !this.desactive() && this.texte().trim() !== '');

  private readonly champ = viewChild<ElementRef<HTMLTextAreaElement>>('champ');

  constructor() {
    // Le focus revient à la saisie dès qu'elle est de nouveau active.
    effect(() => {
      if (!this.desactive()) setTimeout(() => this.champ()?.nativeElement.focus());
    });
  }

  protected surSaisie(event: Event): void {
    const el = event.target as HTMLTextAreaElement;
    this.texte.set(el.value);
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }

  protected surEntree(event: Event): void {
    const e = event as KeyboardEvent;
    if (e.shiftKey || e.isComposing) return;
    e.preventDefault();
    this.valider();
  }

  protected soumettre(event: Event): void {
    event.preventDefault();
    this.valider();
  }

  private valider(): void {
    if (!this.peutEnvoyer()) return;
    this.envoyer.emit(this.texte().trim());
    this.texte.set('');
    const el = this.champ()?.nativeElement;
    if (el) {
      el.value = '';
      el.style.height = 'auto';
    }
  }
}
