import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { ConversationStorage } from '../../features/chat/data-access/conversation-storage';
import { PiecesApi } from '../../features/pieces/data-access/pieces.api';
import { cleListe, lireSauvegarde } from '../../features/pieces/data-access/pieces.store';

const ETAPE_1 = '/demande/projet';
const ETAPE_2 = '/demande/pieces';

/** Étape 2 (pièces) : accessible seulement quand le projet est complet (`termine`). */
export const projetCompletGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(ConversationStorage).lireEtat()?.termine ? true : router.parseUrl(ETAPE_1);
};

/** Étape 3 (récap) : projet complet ET toutes les pièces obligatoires déposées. */
export const piecesCompletesGuard: CanActivateFn = () => {
  const router = inject(Router);
  const storage = inject(ConversationStorage);
  const etat = storage.lireEtat();
  if (!etat?.termine) return router.parseUrl(ETAPE_1);

  const deposes = lireSauvegarde().deposes;
  const cle = cleListe(etat.dossier?.type_credit);
  return inject(PiecesApi)
    .init()
    .pipe(
      map((listes) => {
        const obligatoires = (listes[cle] ?? []).filter((p) => p.obligatoire);
        const complet =
          obligatoires.length > 0 &&
          obligatoires.every((p) =>
            p.statut === 'ATTENDU' ? (deposes[p.code]?.length ?? 0) > 0 : p.statut === 'RECU' || p.statut === 'VALIDE',
          );
        return complet ? true : router.parseUrl(ETAPE_2);
      }),
      catchError(() => of(router.parseUrl(ETAPE_2))),
    );
};
