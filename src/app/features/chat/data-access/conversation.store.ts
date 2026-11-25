import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ConversationApi } from './conversation.api';
import { ConversationStorage } from './conversation-storage';
import { ChatMessage, Dossier, ReponseChat } from './conversation.models';

/** Accueil affiché quand la conversation est reprise après rechargement (historique absent du stockage). */
export const ACCUEIL_PAR_DEFAUT =
  'Bonjour, je suis Marie, votre assistante virtuelle. Décrivez-moi librement votre projet : achat immobilier, véhicule, travaux…';

export const MSG_INDISPONIBLE = "L'assistant est indisponible, réessayez.";
export const MSG_TROP_LONG = 'Message trop long (2 000 caractères max).';

/** État de la page chat et enchaînements (init, envoi, erreurs). À fournir au niveau de la page. */
@Injectable()
export class ChatStore {
  private readonly api = inject(ConversationApi);
  private readonly storage = inject(ConversationStorage);
  private sequence = 0;

  readonly conversationId = signal<string | null>(null);
  readonly messages = signal<ChatMessage[]>([]);
  readonly suggestions = signal<string[]>([]);
  readonly dossier = signal<Dossier | null>(null);
  readonly completude = signal<number | null>(null);
  readonly termine = signal(false);
  readonly enCours = signal(false);
  readonly erreur = signal<string | null>(null);
  readonly dernierEnregistrement = signal<Date | null>(null);

  readonly afficherPanneau = computed(() => this.dossier() !== null);

  async init(): Promise<void> {
    const id = this.storage.lire();
    if (id) {
      this.conversationId.set(id);
      const sauvegardes = this.storage.lireMessages().map((m) => (m.statut === 'envoi' ? { ...m, statut: 'erreur' as const } : m));
      const etat = this.storage.lireEtat();
      if (etat) {
        this.dossier.set(etat.dossier);
        this.completude.set(etat.completude);
        this.termine.set(etat.termine);
      }
      this.sequence = sauvegardes.reduce((max, m) => Math.max(max, m.id), 0);
      this.modifier(() => (sauvegardes.length ? sauvegardes : [this.creer('assistant', ACCUEIL_PAR_DEFAUT)]));
      return;
    }
    this.enCours.set(true);
    try {
      await this.demarrer();
    } finally {
      this.enCours.set(false);
    }
  }

  /** Envoie un message (saisie ou suggestion). */
  async envoyer(texte: string): Promise<void> {
    const contenu = texte.trim();
    if (!contenu || this.enCours()) return;
    const message = this.creer('user', contenu, 'envoi');
    this.modifier((liste) => [...liste, message]);
    await this.transmettre(message, true);
  }

  /** Renvoie un message resté en erreur. */
  async reessayer(message: ChatMessage): Promise<void> {
    if (this.enCours() || message.statut !== 'erreur') return;
    this.retirer(message.id);
    await this.envoyer(message.contenu);
  }

  private async transmettre(message: ChatMessage, peutReinitialiser: boolean): Promise<void> {
    this.enCours.set(true);
    this.erreur.set(null);
    this.suggestions.set([]);
    try {
      if (!this.conversationId()) {
        const ok = await this.demarrer();
        if (!ok) {
          this.marquer(message.id, 'erreur');
          return;
        }
        this.remettre({ ...message, statut: 'envoi' });
      }
      const reponse = await firstValueFrom(this.api.envoyer(this.conversationId()!, message.contenu));
      this.marquer(message.id, undefined);
      this.modifier((liste) => [
        ...liste,
        { ...this.creer('assistant', reponse.content), champsAjoutes: reponse.champsAjoutes },
      ]);
      this.appliquer(reponse);
      this.dernierEnregistrement.set(new Date());
    } catch (e) {
      const statut = e instanceof HttpErrorResponse ? e.status : 0;
      if (statut === 404 && peutReinitialiser) {
        this.storage.supprimer();
        this.conversationId.set(null);
        await this.transmettre(message, false);
        return;
      }
      if (statut === 409) {
        this.retirer(message.id); // garde-fou : un tour est déjà en cours côté serveur
      } else if (statut === 400) {
        this.retirer(message.id);
        this.erreur.set(MSG_TROP_LONG);
      } else {
        this.marquer(message.id, 'erreur');
        this.erreur.set(MSG_INDISPONIBLE);
      }
    } finally {
      this.enCours.set(false);
    }
  }

  /** Démarre une nouvelle conversation ; remplace le fil par l'accueil. */
  private async demarrer(): Promise<boolean> {
    try {
      const reponse = await firstValueFrom(this.api.start());
      this.storage.ecrire(reponse.conversationId);
      this.conversationId.set(reponse.conversationId);
      this.dossier.set(null);
      this.completude.set(null);
      this.termine.set(false);
      this.modifier(() => [this.creer('assistant', reponse.content)]);
      this.appliquer(reponse);
      return true;
    } catch {
      this.erreur.set(MSG_INDISPONIBLE);
      return false;
    }
  }

  /** Ne touche qu'aux champs présents : compatible v1 et v1.1. */
  private appliquer(reponse: ReponseChat): void {
    if (reponse.suggestions !== undefined) this.suggestions.set(reponse.suggestions);
    if (reponse.dossier !== undefined) this.dossier.set(reponse.dossier);
    if (reponse.completude !== undefined) this.completude.set(reponse.completude);
    if (reponse.termine !== undefined) this.termine.set(reponse.termine);
    this.storage.ecrireEtat({ dossier: this.dossier(), completude: this.completude(), termine: this.termine() });
  }

  private creer(role: ChatMessage['role'], contenu: string, statut?: ChatMessage['statut']): ChatMessage {
    return { id: ++this.sequence, role, contenu, heure: new Date(), statut };
  }

  /** Met à jour le fil et le persiste dans sessionStorage. */
  private modifier(fn: (liste: ChatMessage[]) => ChatMessage[]): void {
    const liste = fn(this.messages());
    this.messages.set(liste);
    this.storage.ecrireMessages(liste);
  }

  private marquer(id: number, statut: ChatMessage['statut']): void {
    this.modifier((liste) => liste.map((m) => (m.id === id ? { ...m, statut } : m)));
  }

  private retirer(id: number): void {
    this.modifier((liste) => liste.filter((m) => m.id !== id));
  }

  private remettre(message: ChatMessage): void {
    this.modifier((liste) => (liste.some((m) => m.id === message.id) ? liste : [...liste, message]));
  }
}
