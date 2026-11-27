/** Libellés et formats d'affichage (spec API § 5.3) — un seul endroit. */

export const LIBELLES_CHAMPS: Record<string, string> = {
  type_credit: 'Type de crédit',
  sous_type_conso: 'Crédit choisi',
  montant_souhaite: 'Montant',
  prix_bien: 'Prix du bien',
  montant_vehicule: 'Prix du véhicule',
  apport: 'Apport',
  nb_emprunteurs: 'Emprunteurs',
  revenus_nets_mensuels: 'Revenus nets / mois',
  credits_en_cours_mensuels: 'Crédits en cours',
  duree_mois: 'Durée',
};

export const LIBELLES_TYPE_CREDIT: Record<string, string> = {
  immobilier: 'Immobilier',
  consommation: 'Consommation',
  auto: 'Auto',
  professionnel: 'Professionnel',
};

export const LIBELLES_SOUS_TYPE_CONSO: Record<string, string> = {
  pret_personnel: 'Prêt personnel',
  auto_moto: 'Crédit auto / moto',
  travaux: 'Prêt travaux',
  renouvelable: 'Crédit renouvelable',
  loa: 'Location avec option d’achat (LOA)',
  regroupement: 'Regroupement de crédits',
  etudiant: 'Prêt étudiant',
};

const EURO = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});

export function formaterEuro(valeur: number): string {
  return EURO.format(valeur);
}

/** 48 → « 4 ans » ; 18 → « 18 mois ». */
export function formaterDuree(mois: number): string {
  if (mois > 0 && mois % 12 === 0) {
    const ans = mois / 12;
    return ans === 1 ? '1 an' : `${ans} ans`;
  }
  return `${mois} mois`;
}

export function libelleChamp(code: string): string {
  return LIBELLES_CHAMPS[code] ?? code;
}
