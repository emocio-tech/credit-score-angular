import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

/** Zone « Déposez vos fichiers ici » : glisser-déposer ou parcourir ; l'IA range chaque fichier. */
@Component({
  selector: 'app-depot-libre',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="zone"
      [class.survol]="survol()"
      (dragover)="survoler($event, true)"
      (dragleave)="survoler($event, false)"
      (drop)="lacher($event)"
    >
      <span class="icone" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><path d="M17 8l-5-5-5 5"></path><path d="M12 3v12"></path></svg>
      </span>
      <span class="titre">Déposez vos fichiers ici</span>
      <span class="texte">PDF, JPG ou photo. L'IA reconnaît la pièce et la range au bon endroit.</span>
      @if (analyse()) {
        <span class="analyse" role="status">Analyse en cours…</span>
      }
      <button type="button" class="parcourir" [disabled]="analyse()" (click)="champ.click()">Parcourir mes fichiers</button>
      <input #champ class="cache" type="file" multiple accept="application/pdf,image/jpeg,image/png" tabindex="-1" aria-hidden="true" (change)="choisir(champ)" />
    </div>
  `,
  styles: `
    .zone { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 28px 20px; background: #fff; border: 2px dashed #9aa1ac; border-radius: 14px; text-align: center; transition: background 160ms ease, border-color 160ms ease; }
    .zone.survol { background: #eafaf7; border-color: #00c49a; }
    .icone { width: 48px; height: 48px; border-radius: 999px; background: #eafaf7; color: #0b8a70; display: flex; align-items: center; justify-content: center; }
    .titre { font-weight: 700; font-size: 16px; }
    .texte { font-size: 14px; line-height: 1.55; color: #5a6472; }
    .analyse { padding: 4px 12px; border-radius: 999px; background: #ecfbfe; font-size: 13px; font-weight: 700; }
    .parcourir { display: flex; align-items: center; min-height: 44px; padding: 0 22px; border: none; border-radius: 999px; background: #00c49a; font-family: inherit; font-weight: 700; font-size: 14px; color: #22262b; cursor: pointer; transition: background 160ms ease; }
    .parcourir:hover { background: #00a582; }
    .parcourir:disabled { opacity: 0.5; cursor: not-allowed; }
    .parcourir:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(0, 196, 154, 0.35); }
    .cache { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
  `,
})
export class DepotLibreComponent {
  /** Un dépôt libre est en cours d'analyse. */
  readonly analyse = input(false);
  readonly fichiers = output<File[]>();

  protected readonly survol = signal(false);

  protected survoler(evenement: DragEvent, actif: boolean): void {
    evenement.preventDefault();
    this.survol.set(actif);
  }

  protected lacher(evenement: DragEvent): void {
    evenement.preventDefault();
    this.survol.set(false);
    this.emettre(Array.from(evenement.dataTransfer?.files ?? []));
  }

  protected choisir(champ: HTMLInputElement): void {
    const fichiers = Array.from(champ.files ?? []);
    champ.value = '';
    this.emettre(fichiers);
  }

  private emettre(liste: File[]): void {
    if (liste.length) this.fichiers.emit(liste);
  }
}
