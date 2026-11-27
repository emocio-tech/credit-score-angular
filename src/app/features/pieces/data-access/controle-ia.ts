export type NiveauControle = 'ok' | 'alerte';

/** Un point du bloc « Contrôle IA ». `fichierId` relie le point au fichier déposé (retrait). */
export interface PointControle {
  niveau: NiveauControle;
  message: string;
  fichierId?: number;
}

/** Longueur minimale de texte extrait pour considérer le document lisible. */
export const LONGUEUR_MIN_TEXTE = 20;

/** Mots-clés (sans accents, minuscules) attendus dans le texte, par code de pièce connu. */
const MOTS_CLES: Readonly<Record<string, readonly string[]>> = {
  identite: ['carte nationale', 'identite', 'passeport', 'titre de sejour', 'republique francaise'],
  rib: ['iban', 'bic', 'identite bancaire'],
  carte_grise: ['immatriculation', 'carte grise'],
  compromis_vente: ['compromis', 'promesse de vente', 'vendeur', 'acquereur'],
  revenus_salarie: ['bulletin de paie', 'bulletin de salaire', 'salaire', 'net a payer', 'net imposable', 'cotisations'],
  imposition: ['avis d\'impot', 'avis d\'imposition', 'revenu fiscal', 'impot sur le revenu', 'direction generale des finances', 'dgfip'],
  releves: ['releve de compte', 'releve bancaire', 'solde', 'debit', 'credit', 'iban', 'operations'],
  domicile: ['facture', 'quittance', 'loyer', 'electricite', 'gaz', 'eau', 'internet', 'telephone', 'taxe d\'habitation', 'assurance habitation'],
  achat_vehicule: ['bon de commande', 'devis', 'facture', 'vehicule', 'immatriculation', 'concessionnaire'],
  apport: ['epargne', 'livret', 'solde', 'compte', 'donation', 'virement', 'cession'],
};

function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Devine à quelle pièce appartient un texte extrait, parmi les codes proposés :
 * celle dont le plus de mots-clés apparaissent. `null` si aucun mot-clé ne correspond.
 * Indicatif uniquement : le courtier valide le dossier.
 */
export function reconnaitrePiece(texte: string, codes: readonly string[]): string | null {
  const brut = normaliser(texte);
  let meilleur: string | null = null;
  let score = 0;
  for (const code of codes) {
    const n = (MOTS_CLES[code] ?? []).filter((m) => brut.includes(m)).length;
    if (n > score) {
      meilleur = code;
      score = n;
    }
  }
  return meilleur;
}

/**
 * Vérifie, côté front, le texte extrait par le backend pour une pièce.
 * Ce n'est qu'un contrôle indicatif (il ne détecte pas les faux) : le courtier valide le dossier.
 * Pour un code sans mots-clés connus, seule la lisibilité est contrôlée.
 */
export function controlerTexte(code: string, libelle: string, texte: string): PointControle[] {
  if (texte.trim().length < LONGUEUR_MIN_TEXTE) {
    return [{ niveau: 'alerte', message: `${libelle} : le texte du document est illisible ou vide. Déposez un fichier plus net.` }];
  }
  const motsCles = MOTS_CLES[code];
  if (!motsCles) return [];
  const brut = normaliser(texte);
  return motsCles.some((m) => brut.includes(m))
    ? [{ niveau: 'ok', message: `${libelle} : document reconnu.` }]
    : [{ niveau: 'alerte', message: `${libelle} : le document ne semble pas correspondre. Votre courtier le vérifiera.` }];
}
