import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CLE_PIECES, ConversationStorage } from '../../chat/data-access/conversation-storage';
import { LONGUEUR_MIN_TEXTE, PointControle, controlerTexte, reconnaitrePiece } from './controle-ia';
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

/** Valeur de `envois` pendant l'analyse d'un dépôt libre (aucune pièce de ligne ne porte ce code). */
export const CLE_DEPOT_LIBRE = '*';

/** Clé de la liste renvoyée par `/documents/init` : immobilier → `immobilier`, tout autre crédit → `auto`. */
export function cleListe(typeCredit: string | null | undefined): 'immobilier' | 'auto' {
  return typeCredit === 'immobilier' ? 'immobilier' : 'auto';
}

interface Sauvegarde {
  deposes: Record<string, FichierDepose[]>;
  points: PointControle[];
}

export function lireSauvegarde(): Sauvegarde {
  try {
    const brut = sessionStorage.getItem(CLE_PIECES);
    const d = brut ? (JSON.parse(brut) as Partial<Sauvegarde>) : null;
    if (d && typeof d.deposes === 'object' && d.deposes && Array.isArray(d.points)) {
      return { deposes: d.deposes, points: d.points };
    }
  } catch {
    /* sauvegarde illisible : on repart de zéro */
  }
  return { deposes: {}, points: [] };
}

function prochainIdApres(deposes: Record<string, FichierDepose[]>): number {
  const ids = Object.values(deposes).flatMap((l) => l.map((f) => f.id));
  return ids.length ? Math.max(...ids) + 1 : 1;
}

/** État de la page des pièces : liste du backend + fichiers déposés pendant la session. */
@Injectable()
export class PiecesStore {
  private readonly api = inject(PiecesApi);
  private readonly storage = inject(ConversationStorage);
  private readonly restaure = lireSauvegarde();
  private prochainId = prochainIdApres(this.restaure.deposes);

  private readonly catalogue = signal<PieceJointe[]>([]);
  private readonly deposes = signal<Readonly<Record<string, FichierDepose[]>>>(this.restaure.deposes);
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

  private readonly pointsSession = signal<readonly PointControle[]>(this.restaure.points);
  /** Points du « Contrôle IA » : vérifications des fichiers déposés + pièces obligatoires manquantes. */
  readonly pointsControle = computed<PointControle[]>(() => [
    ...this.pointsSession(),
    ...this.pieces()
      .filter((p) => p.obligatoire && p.statut === 'ATTENDU')
      .map((p): PointControle => ({ niveau: 'alerte', message: `${p.libelle} : pièce obligatoire à fournir.` })),
  ]);

  readonly attendues = computed(() => this.pieces().length);
  readonly deposees = computed(() => this.pieces().filter((p) => p.statut === 'RECU' || p.statut === 'VALIDE').length);
  /** Progression du dossier : seules les pièces obligatoires comptent (les facultatives sont exclues). */
  readonly pourcentage = computed(() => {
    const obligatoires = this.pieces().filter((p) => p.obligatoire);
    const deposees = obligatoires.filter((p) => p.statut === 'RECU' || p.statut === 'VALIDE').length;
    return obligatoires.length ? Math.round((deposees / obligatoires.length) * 100) : 0;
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
      this.sauver();
      this.dernierEnregistrement.set(new Date());
    } catch (e) {
      this.erreur.set(e instanceof HttpErrorResponse ? messagePourStatut(e.status) : messagePourStatut(0));
    } finally {
      this.envois.update((l) => this.sans(l, piece.code));
    }
  }

  /**
   * Dépôt libre : envoie chaque fichier (un à la fois), puis le range dans la pièce reconnue
   * parmi celles qui peuvent encore en recevoir. Sans correspondance, il n'est pas rangé.
   */
  async deposerLibres(fichiers: readonly File[]): Promise<void> {
    for (const fichier of fichiers) await this.deposerLibre(fichier);
  }

  private async deposerLibre(fichier: File): Promise<void> {
    const refus = this.controler(fichier);
    if (refus) {
      this.erreur.set(refus);
      return;
    }
    this.erreur.set(null);
    this.envois.update((l) => [...l, CLE_DEPOT_LIBRE]);
    try {
      const reponse = await firstValueFrom(this.api.deposer(fichier));
      const texte = reponse?.text ?? '';
      const ouvertes = this.pieces().filter((p) => p.statut !== 'VALIDE' && p.fichiers.length < p.nombreAttendu);
      const code = texte.trim().length < LONGUEUR_MIN_TEXTE ? null : reconnaitrePiece(texte, ouvertes.map((p) => p.code));
      const piece = ouvertes.find((p) => p.code === code);
      if (piece) {
        const depose: FichierDepose = { id: this.prochainId++, nom: fichier.name };
        this.deposes.update((d) => ({ ...d, [piece.code]: [...(d[piece.code] ?? []), depose] }));
        this.pointsSession.update((l) => [
          ...l,
          { niveau: 'ok', message: `${fichier.name} : reconnu et rangé dans « ${piece.libelle} ».`, fichierId: depose.id },
        ]);
      } else {
        this.pointsSession.update((l) => [
          ...l,
          { niveau: 'alerte', message: `${fichier.name} : pièce non reconnue, elle n'a pas été rangée. Ajoutez-la depuis la ligne concernée.` },
        ]);
      }
      this.sauver();
      this.dernierEnregistrement.set(new Date());
    } catch (e) {
      this.erreur.set(e instanceof HttpErrorResponse ? messagePourStatut(e.status) : messagePourStatut(0));
    } finally {
      this.envois.update((l) => this.sans(l, CLE_DEPOT_LIBRE));
    }
  }

  /** Retire le fichier de la liste affichée (le backend n'expose pas de suppression). */
  retirer(piece: PieceJointe, fichier: FichierDepose): void {
    this.deposes.update((d) => ({ ...d, [piece.code]: (d[piece.code] ?? []).filter((f) => f.id !== fichier.id) }));
    this.pointsSession.update((l) => l.filter((p) => p.fichierId !== fichier.id));
    this.sauver();
  }

  /** Garde en sessionStorage les noms des fichiers déposés et les points du Contrôle IA (survit à l'actualisation). */
  private sauver(): void {
    try {
      sessionStorage.setItem(CLE_PIECES, JSON.stringify({ deposes: this.deposes(), points: this.pointsSession() }));
    } catch {
      /* stockage indisponible : les dépôts ne survivront pas au rechargement */
    }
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
