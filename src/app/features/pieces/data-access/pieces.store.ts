import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ConversationStorage } from '../../chat/data-access/conversation-storage';
import { PointControle, controlerTexte } from './controle-ia';
import {
  MSG_CHARGEMENT,
  MSG_FICHIER_TROP_GROS,
  MSG_FORMAT,
  TAILLE_MAX_OCTETS,
  TYPES_ACCEPTES,
  messagePourStatut,
} from './libelles';
import { PiecesApi } from './pieces.api';
import { FichierDepose, PieceAffichee, PieceJointe } from './pieces.models';

/** Clé de la liste renvoyée par `/documents/init` : immobilier → `immobilier`, tout autre crédit → `auto`. */
export function cleListe(typeCredit: string | null | undefined): 'immobilier' | 'auto' {
  return typeCredit === 'immobilier' ? 'immobilier' : 'auto';
}

/** État de la page des pièces : liste du backend + fichiers déposés pendant la session. */
@Injectable()
export class PiecesStore {
  private readonly api = inject(PiecesApi);
  private readonly storage = inject(ConversationStorage);
  private prochainId = 1;

  private readonly catalogue = signal<PieceJointe[]>([]);
  private readonly deposes = signal<Readonly<Record<string, FichierDepose[]>>>({});
  readonly chargement = signal(false);
  /** Codes des pièces dont l'envoi est en cours. */
  readonly envois = signal<readonly string[]>([]);
  readonly erreur = signal<string | null>(null);
  readonly dernierEnregistrement = signal<Date | null>(null);

  readonly pieces = computed<PieceAffichee[]>(() =>
    this.catalogue().map((p) => {
      const fichiers = this.deposes()[p.code] ?? [];
      // Le statut serveur prime, sauf ATTENDU : un fichier envoyé en session passe à RECU.
      const statut = p.statut === 'ATTENDU' && fichiers.length > 0 ? 'RECU' : p.statut;
      return { ...p, statut, fichiers };
    }),
  );

  private readonly pointsSession = signal<readonly PointControle[]>([]);
  /** Points du « Contrôle IA » : vérifications des fichiers déposés + pièces obligatoires manquantes. */
  readonly pointsControle = computed<PointControle[]>(() => [
    ...this.pointsSession(),
    ...this.pieces()
      .filter((p) => p.obligatoire && p.statut === 'ATTENDU')
      .map((p): PointControle => ({ niveau: 'alerte', message: `${p.libelle} : pièce obligatoire à fournir.` })),
  ]);

  readonly attendues = computed(() => this.pieces().length);
  readonly deposees = computed(() => this.pieces().filter((p) => p.statut === 'RECU' || p.statut === 'VALIDE').length);
  readonly pourcentage = computed(() => {
    const total = this.attendues();
    return total ? Math.round((this.deposees() / total) * 100) : 0;
  });
  /** Toutes les pièces obligatoires sont déposées ou validées. */
  readonly pret = computed(() => {
    const obligatoires = this.pieces().filter((p) => p.obligatoire);
    return obligatoires.length > 0 && obligatoires.every((p) => p.statut === 'RECU' || p.statut === 'VALIDE');
  });

  /** Appelle `GET /documents/init` et retient la liste du type de crédit du projet. */
  async init(): Promise<void> {
    this.chargement.set(true);
    this.erreur.set(null);
    try {
      const listes = await firstValueFrom(this.api.init());
      const cle = cleListe(this.storage.lireEtat()?.dossier?.type_credit);
      this.catalogue.set(listes[cle] ?? []);
      this.dernierEnregistrement.set(new Date());
    } catch {
      this.erreur.set(MSG_CHARGEMENT);
    } finally {
      this.chargement.set(false);
    }
  }

  /** Envoie un fichier vers `POST /documents` et le rattache à la pièce de la ligne. */
  async deposer(piece: PieceJointe, fichier: File): Promise<void> {
    const refus = this.controler(fichier);
    if (refus) {
      this.erreur.set(refus);
      return;
    }
    this.erreur.set(null);
    this.envois.update((l) => [...l, piece.code]);
    try {
      const reponse = await firstValueFrom(this.api.deposer(fichier));
      const depose: FichierDepose = { id: this.prochainId++, nom: fichier.name };
      this.deposes.update((d) => ({ ...d, [piece.code]: [...(d[piece.code] ?? []), depose] }));
      const points = controlerTexte(piece.code, piece.libelle, reponse?.text ?? '').map((p) => ({ ...p, fichierId: depose.id }));
      this.pointsSession.update((l) => [...l, ...points]);
      this.dernierEnregistrement.set(new Date());
    } catch (e) {
      this.erreur.set(e instanceof HttpErrorResponse ? messagePourStatut(e.status) : messagePourStatut(0));
    } finally {
      this.envois.update((l) => this.sans(l, piece.code));
    }
  }

  /** Retire le fichier de la liste affichée (le backend n'expose pas de suppression). */
  retirer(piece: PieceJointe, fichier: FichierDepose): void {
    this.deposes.update((d) => ({ ...d, [piece.code]: (d[piece.code] ?? []).filter((f) => f.id !== fichier.id) }));
    this.pointsSession.update((l) => l.filter((p) => p.fichierId !== fichier.id));
  }

  /** Contrôle de confort avant envoi ; le serveur reste l'autorité. */
  private controler(fichier: File): string | null {
    if (fichier.size > TAILLE_MAX_OCTETS) return MSG_FICHIER_TROP_GROS;
    if (!TYPES_ACCEPTES.includes(fichier.type)) return MSG_FORMAT;
    return null;
  }

  /** Retire une occurrence (plusieurs envois simultanés possibles). */
  private sans(liste: readonly string[], cle: string): string[] {
    const i = liste.indexOf(cle);
    return i < 0 ? [...liste] : [...liste.slice(0, i), ...liste.slice(i + 1)];
  }
}
