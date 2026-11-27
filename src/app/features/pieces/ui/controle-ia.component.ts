import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PointControle } from '../data-access/controle-ia';

/** « 2.2 Contrôle IA » : points issus de la vérification de chaque document reçu. */
@Component({
  selector: 'app-controle-ia',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="carte" aria-labelledby="ctrl-h">
      <div class="entete">
        <h2 id="ctrl-h">2.2 Contrôle IA</h2>
        <span class="compte">{{ points().length }} point{{ points().length > 1 ? 's' : '' }}</span>
      </div>
      <div aria-live="polite" class="points">
        @for (p of points(); track $index) {
          <div [class]="'point ' + p.niveau">
            @if (p.niveau === 'ok') {
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B8A70" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>
            } @else {
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B86A0E" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="M12 8v4"></path><path d="M12 16h.01"></path></svg>
            }
            <p><span class="sr">{{ p.niveau === 'ok' ? 'Conforme : ' : 'À vérifier : ' }}</span>{{ p.message }}</p>
          </div>
        } @empty {
          <p class="vide">Aucun point pour le moment.</p>
        }
      </div>
    </section>
  `,
  styles: `
    .carte { display: flex; flex-direction: column; gap: 12px; padding: 20px; background: #fff; border: 1px solid #e8ebef; border-radius: 14px; box-shadow: 0 1px 2px rgba(34, 38, 43, 0.04), 0 4px 12px rgba(34, 38, 43, 0.05); }
    .entete { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    h2 { margin: 0; font-size: 20px; font-weight: 700; }
    .compte { font-size: 13px; font-weight: 600; color: #5a6472; }
    .points { display: flex; flex-direction: column; gap: 12px; }
    .point { display: flex; gap: 10px; align-items: flex-start; padding: 14px; border-radius: 10px; }
    .point svg { flex: none; }
    .point p { margin: 0; min-width: 0; font-size: 14px; line-height: 1.55; overflow-wrap: anywhere; }
    .ok { background: #eafaf7; }
    .alerte { background: #fff9f3; }
    .vide { margin: 0; font-size: 14px; color: #5a6472; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  `,
})
export class ControleIaComponent {
  readonly points = input.required<readonly PointControle[]>();
}
