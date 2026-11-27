export type TypeCredit = 'immobilier' | 'consommation' | 'auto' | 'professionnel';

/** Champs du dossier : noms en snake_case, partagés avec l'API (spec API § 5.1). */
export interface Dossier {
  type_credit?: TypeCredit | null;
  sous_type_conso?: string | null;
  montant_souhaite?: number | null;
  prix_bien?: number | null;
  /** Envoyé par le backend pour les crédits auto (hors spec § 5.1). */
  montant_vehicule?: number | null;
  apport?: number | null;
  nb_emprunteurs?: number | null;
  revenus_nets_mensuels?: number | null;
  credits_en_cours_mensuels?: number | null;
  duree_mois?: number | null;
  /** Calculés par le backend (D3) : le front ne calcule rien. */
  frais_notaire_estimes?: number | null;
  besoin_financement?: number | null;
}

/** v1 : conversationId + content. Les autres champs sont v1.1 (facultatifs). */
export interface ReponseChat {
  conversationId: string;
  content: string;
  suggestions?: string[];
  champsAjoutes?: string[];
  dossier?: Dossier;
  completude?: number;
  termine?: boolean;
}

export interface Erreur {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ChatMessage {
  id: number;
  role: 'assistant' | 'user';
  contenu: string;
  heure: Date;
  statut?: 'envoi' | 'erreur';
  champsAjoutes?: string[];
}

/** Partie de l'état du chat qui alimente le panneau « Votre dossier ». */
export interface EtatDossier {
  dossier: Dossier | null;
  completude: number | null;
  termine: boolean;
}
