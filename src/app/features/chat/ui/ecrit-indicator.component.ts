import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-ecrit-indicator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ligne">
      <span class="avatar" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"></path></svg>
      </span>
      <span class="bulle">L'assistant écrit<span class="points" aria-hidden="true">…</span></span>
    </div>
  `,
  styles: `
    .ligne { display: flex; gap: 10px; align-items: flex-end; }
    .avatar { flex: none; width: 28px; height: 28px; border-radius: 999px; background: #eafaf7; color: #0b8a70; display: flex; align-items: center; justify-content: center; }
    .bulle { padding: 12px 16px; background: #eef1f4; border-radius: 14px 14px 14px 4px; font-size: 14px; color: #5a6472; }
    .points { animation: clignote 1.2s infinite; }
    @keyframes clignote { 50% { opacity: 0.25; } }
    @media (prefers-reduced-motion: reduce) { .points { animation: none; } }
  `,
})
export class EcritIndicatorComponent {}
