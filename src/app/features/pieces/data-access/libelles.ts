import { StatutPiece } from './pieces.models';

/** Libellés d'affichage — un seul endroit. */

export const LIBELLES_STATUT: Record<StatutPiece, string> = {
  ATTENDU: 'À fournir',
  RECU: 'Reçu',
  VALIDE: 'Vérifié',
  REFUSE: 'Refusé',
};

export const TAILLE_MAX_OCTETS = 10 * 1024 * 1024;
export const TYPES_ACCEPTES = ['application/pdf', 'image/jpeg', 'image/png'];

export const MSG_FICHIER_TROP_GROS = 'Fichier trop volumineux (10 Mo maximum).';
export const MSG_FORMAT = 'Format non accepté : déposez un PDF, un JPEG ou un PNG.';
export const MSG_INDISPONIBLE = 'Le service est indisponible, réessayez.';
export const MSG_CHARGEMENT = 'Impossible de charger la liste des pièces.';

/** Le corps brut d'une erreur n'est jamais affiché. */
export function messagePourStatut(statut: number): string {
  switch (statut) {
    case 413:
      return MSG_FICHIER_TROP_GROS;
    case 400:
    case 415:
      return MSG_FORMAT;
    default:
      return MSG_INDISPONIBLE;
  }
}
