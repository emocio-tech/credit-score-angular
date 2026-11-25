import { Injectable } from '@angular/core';

export const CLE_CONVERSATION = 'creditscore.conversationId';

/** Seul l'identifiant est stocké : jamais de message ni de donnée du dossier. */
@Injectable({ providedIn: 'root' })
export class ConversationStorage {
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
    } catch {
      /* rien à faire */
    }
  }
}
