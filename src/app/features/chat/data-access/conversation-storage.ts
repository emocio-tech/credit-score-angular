import { Injectable } from '@angular/core';
import { ChatMessage, EtatDossier } from './conversation.models';

export const CLE_CONVERSATION = 'creditscore.conversationId';

export const CLE_MESSAGES = 'creditscore.messages';
export const CLE_ETAT = 'creditscore.etat';
/** Fichiers déposés sur la page des pièces (noms seulement) et points du Contrôle IA. */
export const CLE_PIECES = 'creditscore.pieces';

/** Stocke dans sessionStorage l'identifiant de conversation, les messages et l'état du dossier. */
@Injectable({ providedIn: 'root' })
export class ConversationStorage {
  lireEtat(): EtatDossier | null {
    try {
      const brut = sessionStorage.getItem(CLE_ETAT);
      return brut ? (JSON.parse(brut) as EtatDossier) : null;
    } catch {
      return null;
    }
  }

  ecrireEtat(etat: EtatDossier): void {
    try {
      sessionStorage.setItem(CLE_ETAT, JSON.stringify(etat));
    } catch {
      /* stockage indisponible : le panneau ne survivra pas au rechargement */
    }
  }

  lireMessages(): ChatMessage[] {
    try {
      const brut = sessionStorage.getItem(CLE_MESSAGES);
      if (!brut) return [];
      const donnees: unknown = JSON.parse(brut);
      if (!Array.isArray(donnees)) return [];
      return donnees.map((m) => ({ ...m, heure: new Date(m.heure) }) as ChatMessage);
    } catch {
      return [];
    }
  }

  ecrireMessages(messages: ChatMessage[]): void {
    try {
      sessionStorage.setItem(CLE_MESSAGES, JSON.stringify(messages));
    } catch {
      /* stockage indisponible : les messages ne survivront pas au rechargement */
    }
  }

  lire(): string | null {
    try {
      return sessionStorage.getItem(CLE_CONVERSATION);
    } catch {
      return null;
    }
  }

  ecrire(id: string): void {
    try {
      sessionStorage.setItem(CLE_CONVERSATION, id);
    } catch {
      /* stockage indisponible : la conversation ne survivra pas au rechargement */
    }
  }

  supprimer(): void {
    try {
      sessionStorage.removeItem(CLE_CONVERSATION);
      sessionStorage.removeItem(CLE_MESSAGES);
      sessionStorage.removeItem(CLE_ETAT);
      sessionStorage.removeItem(CLE_PIECES);
    } catch {
      /* rien à faire */
    }
  }
}
