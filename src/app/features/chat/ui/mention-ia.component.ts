import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Transparence IA (AI Act). */
@Component({
  selector: 'app-mention-ia',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3a4150" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path></svg>
    <p>Vos réponses sont structurées par une IA. Votre courtier relit et valide le dossier avant tout envoi aux banques.</p>
  `,
  styles: `
    :host { display: flex; gap: 12px; align-items: flex-start; padding: 16px; background: #ecfbfe; border-radius: 14px; }
    svg { flex: none; }
    p { margin: 0; font-size: 14px; line-height: 1.55; color: #3a4150; }
  `,
})
export class MentionIaComponent {}
