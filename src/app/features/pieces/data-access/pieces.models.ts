/** Types de l'API documents du backend (`DocumentController`). */

/** Enum Java `StatutPiece`, sérialisé tel quel. */
export type StatutPiece = 'ATTENDU' | 'RECU' | 'VALIDE' | 'REFUSE';

/** Record Java `PieceJointe`. */
export interface PieceJointe {
  code: string;
  libelle: string;
  nombreAttendu: number;
  obligatoire: boolean;
  statut: StatutPiece;
}

/** `GET /api/documents/init` : une liste de pièces par type de crédit (clés `auto`, `immobilier`). */
export type ReponseInit = Record<string, PieceJointe[]>;

/** `POST /api/documents` : texte extrait du fichier. */
export interface ReponseExtraction {
  text: string;
}

/** Fichier envoyé pendant la session ; le backend n'en garde pas de liste côté API. */
export interface FichierDepose {
  id: number;
  nom: string;
}

/** Une ligne de la liste : la pièce attendue et les fichiers déposés dessus. */
export interface PieceAffichee extends PieceJointe {
  fichiers: FichierDepose[];
}
