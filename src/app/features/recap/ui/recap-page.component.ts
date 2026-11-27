import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConversationStorage } from '../../chat/data-access/conversation-storage';
import { Dossier } from '../../chat/data-access/conversation.models';
import {
  LIBELLES_SOUS_TYPE_CONSO,
  LIBELLES_TYPE_CREDIT,
  formaterDuree,
  formaterEuro,
} from '../../chat/data-access/libelles';
import { EtapesSidebarComponent } from '../../chat/ui/etapes-sidebar.component';
import { PiecesStore } from '../../pieces/data-access/pieces.store';

interface Ligne {
  libelle: string;
  valeur: string;
}

/** Étape 3 du parcours : récapitulatif du dossier et envoi au courtier. */
@Component({
  selector: 'app-recap-page',
  imports: [DatePipe, RouterLink, EtapesSidebarComponent],
  providers: [PiecesStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="coque">
      <app-etapes-sidebar class="lateral" [etape]="3" [completude]="store.pourcentage()" [etape2Accessible]="true" [etape3Accessible]="true" />

      <main>
        <div class="barre-haute">
          <nav aria-label="Fil d'Ariane">
            Demande de crédit / <span class="courant">3. Récap et envoi</span>
          </nav>
          @if (store.dernierEnregistrement(); as heure) {
            <span class="brouillon">Brouillon enregistré à {{ heure | date: 'HH:mm' }}</span>
          }
        </div>

        <div class="titre">
          <h1>Récapitulatif du dossier</h1>
          <p>Synthèse préparée à partir de vos réponses et de vos pièces. Relisez-la avant l'envoi.</p>
        </div>

        @if (!dossier()) {
          <p class="vide">
            Aucune information de projet trouvée. <a routerLink="/demande/projet">Commencez par décrire votre projet.</a>
          </p>
        }

        @if (chiffres().length) {
          <div class="chiffres">
            @for (c of chiffres(); track c.libelle) {
              <div class="chiffre">
                <span class="petit">{{ c.libelle }}</span>
                <span class="grand">{{ c.valeur }}</span>
              </div>
            }
          </div>
        }

        <div class="colonnes">
          <div class="gauche">
            <div class="cartes">
              <section class="carte">
                <div class="entete">
                  <h2>3.1 Projet</h2>
                  <a routerLink="/demande/projet">Modifier</a>
                </div>
                <dl>
                  @for (l of projet(); track l.libelle) {
                    <div class="ligne"><dt>{{ l.libelle }}</dt><dd>{{ l.valeur }}</dd></div>
                  } @empty {
                    <p class="vide">Rien de renseigné pour le moment.</p>
                  }
                </dl>
              </section>

              <section class="carte">
                <div class="entete">
                  <h2>3.2 Emprunteurs et charges</h2>
                  <a routerLink="/demande/projet">Modifier</a>
                </div>
                <dl>
                  @for (l of charges(); track l.libelle) {
                    <div class="ligne"><dt>{{ l.libelle }}</dt><dd>{{ l.valeur }}</dd></div>
                  }
                  <div class="ligne"><dt>Pièces fournies</dt><dd>{{ store.deposees() }} / {{ store.attendues() }}</dd></div>
                </dl>
              </section>
            </div>

            <section class="attention">
              <h2>3.3 Points d'attention pour le courtier</h2>
              @if (manquantes().length) {
                <div class="point a-completer">
                  <span class="etiquette">À compléter</span>
                  <ul>
                    @for (libelle of manquantes(); track libelle) {
                      <li>{{ libelle }} : pièce obligatoire manquante.</li>
                    }
                  </ul>
                  <a routerLink="/demande/pieces">Ajouter les pièces</a>
                </div>
              } @else {
                <div class="point complet">
                  <span class="etiquette">Pièces</span>
                  <p>Toutes les pièces obligatoires ont été fournies.</p>
                </div>
              }
              <div class="note">
                <label for="note-courtier">Message pour votre courtier (facultatif)</label>
                <textarea
                  id="note-courtier"
                  rows="3"
                  maxlength="1000"
                  placeholder="Ex. : nous souhaitons une réponse avant la signature du compromis."
                  [value]="message()"
                  [disabled]="envoye()"
                  (input)="message.set($any($event.target).value)"
                ></textarea>
              </div>
            </section>
          </div>

          <aside aria-label="Envoi au courtier" class="envoi">
            <h2>Votre courtier</h2>
            <div class="identite">
              <span class="avatar" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="4"></circle><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path></svg>
              </span>
              <div class="qui">
                <span class="nom">Credit agency</span>
                <span class="petit">[Cabinet] · ORIAS n° [numéro]</span>
              </div>
            </div>
            <p class="explication">Votre courtier relit le dossier, complète l'analyse et le présente aux banques partenaires. Réponse sous [délai].</p>

            @if (!envoye()) {
              <div class="formulaire">
                <label class="case">
                  <input type="checkbox" [checked]="autorise()" (change)="autorise.set(!autorise())" />
                  J'autorise la transmission de mon dossier et de mes pièces à mon courtier.
                </label>
                <label class="case">
                  <input type="checkbox" [checked]="certifie()" (change)="certifie.set(!certifie())" />
                  Je certifie l'exactitude des informations déclarées.
                </label>
                <button type="button" class="envoyer" [disabled]="!peutEnvoyer()" (click)="envoyer()">
                  Envoyer au courtier
                  @if (peutEnvoyer()) {
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"></path><path d="M22 2 15 22 11 13 2 9 22 2z"></path></svg>
                  }
                </button>
                @if (manquantes().length) {
                  <span class="petit centre">Vous pourrez ajouter les pièces manquantes après l'envoi.</span>
                }
              </div>
            } @else {
              <div class="confirmation" role="status">
                <div class="succes">
                  <span class="rond" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>
                  </span>
                  <span class="gras">Dossier envoyé</span>
                </div>
                <p>
                  Votre courtier a reçu le dossier et {{ store.deposees() }} pièce{{ store.deposees() > 1 ? 's' : '' }}.
                  Vous serez prévenu dès qu'il l'aura relu.
                </p>
                <button type="button" class="secondaire" (click)="revoir()">Revoir le dossier</button>
              </div>
            }
          </aside>
        </div>
      </main>
    </div>
  `,
  styles: `
    :host { display: block; min-height: 100vh; font-family: 'Quicksand', 'Trebuchet MS', 'Segoe UI', sans-serif; font-weight: 500; color: #22262b; background: #f8f9fb; }
    .coque { min-height: 100vh; display: flex; flex-wrap: wrap; align-items: stretch; }
    .lateral { flex: 1 1 240px; min-width: 0; }
    main { flex: 999 1 560px; min-width: 0; box-sizing: border-box; padding: 28px 32px 40px; display: flex; flex-direction: column; gap: 24px; }
    .barre-haute { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
    nav { font-size: 14px; color: #5a6472; }
    .courant { color: #22262b; font-weight: 600; }
    .brouillon { font-size: 13px; color: #5a6472; }
    .titre { display: flex; flex-direction: column; gap: 6px; }
    h1 { margin: 0; font-size: 30px; font-weight: 700; line-height: 1.15; }
    .titre p { margin: 0; font-size: 15px; color: #5a6472; }
    h2 { margin: 0; font-size: 20px; font-weight: 700; }
    a { color: #22262b; font-weight: 600; text-decoration-color: #00c49a; text-decoration-thickness: 2px; text-underline-offset: 3px; }
    a:hover { color: #0b8a70; }
    .petit { font-size: 13px; color: #5a6472; }
    .centre { text-align: center; }
    .vide { margin: 0; font-size: 14px; color: #5a6472; }
    .chiffres { display: flex; flex-wrap: wrap; gap: 16px; }
    .chiffre { flex: 1 1 200px; display: flex; flex-direction: column; gap: 6px; padding: 20px; background: #fff; border: 1px solid #e8ebef; border-radius: 14px; box-shadow: 0 1px 2px rgba(34, 38, 43, 0.04), 0 4px 12px rgba(34, 38, 43, 0.05); }
    .chiffre .petit { font-weight: 600; }
    .grand { font-size: 30px; font-weight: 700; line-height: 1.15; overflow-wrap: anywhere; }
    .colonnes { display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start; }
    .gauche { flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 24px; }
    .cartes { display: flex; flex-wrap: wrap; gap: 16px; }
    .carte { flex: 1 1 260px; min-width: 0; display: flex; flex-direction: column; gap: 8px; padding: 20px; background: #fff; border: 1px solid #e8ebef; border-radius: 14px; }
    .entete { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
    .entete a { font-size: 14px; }
    dl { margin: 0; display: flex; flex-direction: column; }
    .ligne { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid #e8ebef; }
    .ligne:last-child { border-bottom: none; }
    dt { font-size: 14px; color: #5a6472; }
    dd { margin: 0; font-size: 14px; font-weight: 700; text-align: right; overflow-wrap: anywhere; }
    .attention { display: flex; flex-direction: column; gap: 12px; }
    .point { display: flex; flex-direction: column; gap: 6px; padding: 16px; border-radius: 14px; }
    .point p, .point ul { margin: 0; font-size: 14px; line-height: 1.55; }
    .point ul { padding-left: 18px; }
    .a-completer { background: #feeeee; }
    .complet { background: #eafaf7; }
    .etiquette { font-size: 13px; font-weight: 700; color: #3a4150; }
    .note { display: flex; flex-direction: column; gap: 6px; }
    .note label { font-size: 13px; font-weight: 700; color: #3a4150; }
    textarea { box-sizing: border-box; width: 100%; padding: 12px 14px; border: 1px solid #9aa1ac; border-radius: 10px; background: #fff; font-family: inherit; font-size: 15px; font-weight: 500; color: #22262b; resize: vertical; }
    textarea:disabled { background: #eef1f4; }
    textarea:focus-visible, input:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(0, 196, 154, 0.35); }
    .envoi { flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; gap: 16px; padding: 24px; background: #fff; border: 1px solid #e8ebef; border-radius: 14px; box-shadow: 0 6px 24px rgba(34, 38, 43, 0.1); }
    .identite { display: flex; align-items: center; gap: 12px; }
    .avatar { flex: none; width: 48px; height: 48px; border-radius: 999px; background: #eafaf7; color: #0b8a70; display: flex; align-items: center; justify-content: center; }
    .qui { display: flex; flex-direction: column; gap: 2px; }
    .nom { font-weight: 700; font-size: 16px; }
    .explication { margin: 0; font-size: 14px; line-height: 1.55; color: #5a6472; }
    .formulaire { display: flex; flex-direction: column; gap: 14px; padding-top: 16px; border-top: 1px solid #e8ebef; }
    .case { display: flex; gap: 10px; align-items: flex-start; font-size: 14px; line-height: 1.5; cursor: pointer; }
    .case input { flex: none; width: 20px; height: 20px; margin: 0; accent-color: #00a582; cursor: pointer; }
    .envoyer { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 52px; border: none; border-radius: 999px; background: #00c49a; font-family: inherit; font-size: 16px; font-weight: 700; color: #22262b; cursor: pointer; transition: background 160ms ease; }
    .envoyer:hover:not(:disabled) { background: #00a582; }
    .envoyer:disabled { background: #eef1f4; color: #5a6472; cursor: not-allowed; }
    .envoyer:focus-visible, .secondaire:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(0, 196, 154, 0.35); }
    .confirmation { display: flex; flex-direction: column; gap: 10px; padding: 18px; background: #eafaf7; border-radius: 14px; }
    .confirmation p { margin: 0; font-size: 14px; line-height: 1.55; }
    .succes { display: flex; align-items: center; gap: 10px; }
    .rond { width: 32px; height: 32px; border-radius: 999px; background: #00c49a; color: #22262b; display: flex; align-items: center; justify-content: center; }
    .gras { font-size: 18px; font-weight: 700; }
    .secondaire { align-self: flex-start; min-height: 44px; padding: 0 18px; border: 1px solid #9aa1ac; border-radius: 999px; background: #fff; font-family: inherit; font-size: 14px; font-weight: 600; color: #22262b; cursor: pointer; transition: background 160ms ease; }
    .secondaire:hover { background: #eef1f4; }
    @media (max-width: 600px) { main { padding: 20px 16px 32px; } }
  `,
})
export class RecapPageComponent implements OnInit {
  protected readonly store = inject(PiecesStore);
  private readonly chat = inject(ConversationStorage);

  protected readonly dossier = computed<Dossier | null>(() => this.chat.lireEtat()?.dossier ?? null);

  protected readonly autorise = signal(false);
  protected readonly certifie = signal(false);
  protected readonly envoye = signal(false);
  protected readonly message = signal('');

  protected readonly peutEnvoyer = computed(() => this.autorise() && this.certifie());

  /** Libellés des pièces obligatoires encore à fournir. */
  protected readonly manquantes = computed(() =>
    this.store
      .pieces()
      .filter((p) => p.obligatoire && p.statut !== 'RECU' && p.statut !== 'VALIDE')
      .map((p) => p.libelle),
  );

  /** Grandes valeurs du haut de page : seulement celles que le backend a fournies. */
  protected readonly chiffres = computed<Ligne[]>(() => {
    const d = this.dossier();
    if (!d) return [];
    const l: Ligne[] = [];
    if (d.besoin_financement != null) l.push({ libelle: 'Besoin de financement', valeur: formaterEuro(d.besoin_financement) });
    else if (d.montant_souhaite != null) l.push({ libelle: 'Montant souhaité', valeur: formaterEuro(d.montant_souhaite) });
    if (d.duree_mois != null) l.push({ libelle: 'Durée souhaitée', valeur: formaterDuree(d.duree_mois) });
    return l;
  });

  protected readonly projet = computed<Ligne[]>(() => {
    const d = this.dossier();
    if (!d) return [];
    const l: Ligne[] = [];
    if (d.type_credit) {
      const type = LIBELLES_TYPE_CREDIT[d.type_credit] ?? d.type_credit;
      const sous = d.sous_type_conso ? (LIBELLES_SOUS_TYPE_CONSO[d.sous_type_conso] ?? d.sous_type_conso) : null;
      l.push({ libelle: 'Type', valeur: sous ? `${type} · ${sous}` : type });
    }
    if (d.prix_bien != null) l.push({ libelle: 'Prix du bien', valeur: formaterEuro(d.prix_bien) });
    if (d.montant_vehicule != null) l.push({ libelle: 'Prix du véhicule', valeur: formaterEuro(d.montant_vehicule) });
    if (d.montant_souhaite != null) l.push({ libelle: 'Montant souhaité', valeur: formaterEuro(d.montant_souhaite) });
    if (d.frais_notaire_estimes != null) l.push({ libelle: 'Frais de notaire (est.)', valeur: formaterEuro(d.frais_notaire_estimes) });
    if (d.apport != null) l.push({ libelle: 'Apport', valeur: formaterEuro(d.apport) });
    return l;
  });

  protected readonly charges = computed<Ligne[]>(() => {
    const d = this.dossier();
    if (!d) return [];
    const l: Ligne[] = [];
    if (d.nb_emprunteurs != null) l.push({ libelle: 'Emprunteurs', valeur: String(d.nb_emprunteurs) });
    if (d.revenus_nets_mensuels != null) l.push({ libelle: 'Revenus nets', valeur: `${formaterEuro(d.revenus_nets_mensuels)} / mois` });
    if (d.credits_en_cours_mensuels != null) l.push({ libelle: 'Crédits en cours', valeur: `${formaterEuro(d.credits_en_cours_mensuels)} / mois` });
    return l;
  });

  ngOnInit(): void {
    void this.store.init();
  }

  /** Aucun endpoint d'envoi n'existe côté backend : seul l'état d'affichage change. */
  protected envoyer(): void {
    if (this.peutEnvoyer()) this.envoye.set(true);
  }

  protected revoir(): void {
    this.envoye.set(false);
    this.autorise.set(false);
    this.certifie.set(false);
  }
}
