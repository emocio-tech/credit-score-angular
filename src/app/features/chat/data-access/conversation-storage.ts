import { Injectable } from '@angular/core';
import { ChatMessage } from './conversation.models';

export const CLE_CONVERSATION = 'creditscore.conversationId';

export const CLE_MESSAGES = 'creditscore.messages';

/** Stocke dans sessionStorage l'identifiant de conversation et la liste des messages. */
@Injectable({ providedIn: 'root' })
export class ConversationStorage {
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
    } catch {
      /* rien à faire */
    }
  }
}
