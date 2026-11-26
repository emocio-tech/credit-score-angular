# Plan d'implémentation — Page 2 « Pièces justificatives »

| | |
|---|---|
| Version | 0.1 — 26/11/2026 |
| Périmètre | Front Angular : page des pièces (étape 2 du parcours) |
| Références | Spec API 002 v0.3 `spec-api-pieces-justificatives.md` · Design : `docs/design/Emocio · 2 · Pièces justificatives-html` · Plan de la page chat (`docs/chat/plan-implementation-page-chat.md`) |
| Route | `/demande/pieces` (déjà ciblée par le bouton « Continuer vers les pièces » du chat) |

---

## 1. Ce que la page doit faire

| Élément du design | Comportement | Source |
|---|---|---|
| En-tête « 2 / 6 pièces vérifiées » | compteur | `GET /pieces` → `resume.verifiees` / `resume.attendues` |
| Liste « 2.1 Pièces demandées » | une ligne par pièce : icône, libellé, sous-titre, badge de statut, bouton « Ajouter » | `GET /pieces` → `pieces` |
| Badge | `verifiee` Vérifié · `incomplete` Incomplet · `a_verifier` À vérifier par le courtier · `manquante` À fournir · « Analyse en cours » pendant l'envoi | `piece.statut` + état d'envoi du front (spec § 8) |
| Bouton « Ajouter » | ouvre le sélecteur de fichier ; envoi vers la pièce de la ligne ; masqué si la pièce est `verifiee` (sinon 409 `PIECE_COMPLETE`) | `POST /pieces/{code}/fichiers` |
| Puces de fichiers (« E1 · juil. ») | un fichier = une puce ; bouton × pour supprimer | `pieces[].fichiers[]` · `DELETE /fichiers/{id}` |
| Zone « Déposez vos fichiers ici » | glisser-déposer ou « Parcourir mes fichiers » (multiple) ; l'IA range chaque fichier | `POST /fichiers` (un appel par fichier) |
| « 2.2 Contrôle IA » | points : motifs de refus, motifs « à vérifier », alertes de cohérence, pièces manquantes | `verification.motifs`, `verification.alertes`, `piece.statut` |
| Suggestion de rangement | « Le ranger dans … ? » quand un dépôt est refusé avec `suggestion_piece` | `POST /fichiers/{id}/reclasser` |
| Mention de confidentialité | statique | — |
| « Voir le récapitulatif » | actif quand toutes les pièces **obligatoires** sont `verifiee` ou `a_verifier` (spec § 8) | `pieces[].obligatoire`, `statut` |
| « Brouillon enregistré à HH:MM » | heure de la dernière réponse réussie de l'API | store |
| Barre « Dossier complété » (menu) | provisoire : part de pièces vérifiées (voir D4) | `resume` |

---

## 2. Décisions et écarts à valider

| # | Sujet | Constat | Décision retenue |
|---|---|---|---|
| D1 | `dossier_id` | Spec 001 § 3 : le `conversationId` sert d'identifiant de dossier, y compris pour la spec 002 | Lu dans `sessionStorage` via `ConversationStorage`. Absent → message « Commencez par décrire votre projet » + lien vers `/demande/projet` |
| D2 | Base d'URL | Spec 002 annonce `/api/v1`, spec 001 et le chat utilisent `/api` | `/api` (même backend, même proxy). **Une seule constante** (`pieces.api.ts`) à changer si `/v1` est confirmé |
| D3 | Dépôt synchrone | Réponse en ≤ 30 s | Badge « Analyse en cours » (par ligne, ou dans la zone de dépôt libre) tant que l'appel est en vol ; l'envoi suit un fichier à la fois |
| D4 | Progression globale | Non définie (D6 du plan chat) | Provisoire : `verifiees / attendues`. À remplacer quand la spec 003 la définit |
| D5 | Puces « E2 · sept. manquant » | L'API ne renvoie ni la période lue ni les périodes manquantes (spec § 8 les évoque sans les décrire dans § 4.1) | `periode` facultative sur un fichier : puce « E1 · sept. » si présente, sinon le nom du fichier. La puce « manquant » n'est **pas** affichée (aucune source) ; le sous-titre donne « n / N reçus » |
| D6 | Question « Prélèvement de 180 € … crédit en cours ? » (design) | Aucun champ ni endpoint | **Non implémenté** ; le bloc Contrôle IA n'affiche que ce que l'API renvoie |
| D7 | Texte de conservation | `[durée de conservation]` à définir avec le DPO (spec § 7) | Placeholder conservé dans le libellé : à remplacer |
| D8 | Aperçu | `GET …/apercu` existe mais le design n'affiche pas de miniature | Non utilisé en v1 |
| D9 | Suppression | Absente du design, mais nécessaire (409 `PIECE_COMPLETE`) | Ajout d'un bouton × sur chaque puce de fichier |
| D10 | Récapitulatif | L'étape 3 n'existe pas encore | Lien vers `/demande/recapitulatif` (route à créer) |

---

## 3. Architecture front

```
src/app/features/pieces/
├── data-access/
│   ├── pieces.models.ts     types de la spec § 4 (PieceAttendue, Fichier, Verification, …)
│   ├── libelles.ts          statuts, motifs/messages d'erreur HTTP (§ 4.7) — un seul fichier
│   ├── pieces.api.ts        liste, dépôt (pièce / libre), suppression, reclassement
│   └── pieces.store.ts      état (signals) + enchaînements
├── ui/
│   ├── pieces-page.component.ts       page : menu + en-tête + liste + colonne de droite
│   ├── piece-ligne.component.ts       une ligne de la liste
│   ├── depot-libre.component.ts       zone de dépôt
│   └── controle-ia.component.ts       « 2.2 Contrôle IA »
└── pieces.routes.ts
```

Le menu latéral (`EtapesSidebarComponent`, feature chat) est réutilisé : on lui ajoute une entrée `etape` (1 | 2) et des liens entre étapes.

### 3.1 État (store)

| Signal | Rôle |
|---|---|
| `dossierId` | identifiant lu au démarrage |
| `pieces`, `resume` | réponse de `GET /pieces` |
| `chargement` | première lecture en cours |
| `envois` | codes des pièces en cours d'analyse (`'*'` = dépôt libre) |
| `points` | éléments du Contrôle IA issus des dépôts de la session (refus, suggestions) |
| `erreur` | bandeau d'erreur |
| `dernierEnregistrement` | heure |
| Calculés | `pret` (récapitulatif activable), `pourcentage`, `pointsControle` (points de session + alertes/motifs des fichiers + manquantes) |

### 3.2 Enchaînements

```
init()          dossierId absent → état « sans dossier » ; sinon GET /pieces
deposer(code, fichier, emprunteur?)   envois += code · POST · refus → point + suggestion · recharger GET · envois -= code
deposerLibre(fichier)                 idem avec POST /fichiers
supprimer(fichier) · reclasser(fichier, code)   puis recharger GET
Erreurs HTTP : 400 / 404 / 409 / 413 / 415 / 422 / 502 / 504 → message en français (libelles.ts), jamais le corps brut
```

Pièce « par emprunteur » : `emprunteur` obligatoire (400 sinon). L'UI envoie le champ `emprunteur` de la ligne.
*Hypothèse à confirmer :* `GET /pieces` renvoie une ligne par pièce et par emprunteur (exemple § 4.1 : champ `emprunteur`).

## 3.3 État de réalisation

Lots 0 à 3 réalisés : `src/app/features/pieces/` (store, API, 4 composants, route `/demande/pieces`) ; `EtapesSidebarComponent` reçoit l'entrée `etape` et des liens entre étapes. Tests P01–P10 au vert (`ng test --configuration ci`). Reste le lot 4 (accessibilité, e2e, recette avec le vrai backend).

---

## 4. Règles de réalisation

- Le front **n'applique aucune règle d'acceptation** (R1–R10) : il affiche `statut`, `motifs`, `alertes` reçus.
- Texte brut uniquement (`{{ }}`) ; noms de fichiers non interprétés.
- Contrôle de confort côté front (10 Mo, PDF/JPEG/PNG) pour éviter un aller-retour ; le serveur reste l'autorité (413 / 415).
- Rien dans `console.log` ; rien d'autre que l'identifiant dans `sessionStorage`.
- Design : couleurs, rayons, ombres de l'artboard ; cibles tactiles ≥ 44 px ; responsive (colonne droite sous la liste en mobile).

---

## 5. Lots

| Lot | Contenu | Estimation |
|---|---|---|
| 0 | Route, modèles, libellés | 0,5 j |
| 1 | API + store + tests unitaires (`HttpTestingController`) | 1,5 j |
| 2 | UI conforme au design | 2 j |
| 3 | Branchement, erreurs, reclassement, suppression | 1 j |
| 4 | Accessibilité, e2e, recette avec le vrai backend | 1,5 j |

---

## 6. Tests

| ID | Type | Scénario | Attendu |
|---|---|---|---|
| P01 | unit | `init()` sans dossier | aucun appel HTTP ; état « sans dossier » |
| P02 | unit | `init()` avec dossier | `GET /dossiers/{id}/pieces` ; pièces et résumé renseignés |
| P03 | unit | dépôt sur une pièce | `POST …/pieces/{code}/fichiers` en `multipart` (partie `fichier`, + `emprunteur`) ; « analyse en cours » pendant l'appel ; rechargement ensuite |
| P04 | unit | dépôt libre | `POST …/fichiers` |
| P05 | unit | dépôt refusé avec `suggestion_piece` | point de contrôle avec le message du motif ; reclassement → `POST …/reclasser` |
| P06 | unit | 413 / 415 / 409 | message adapté, pas de plantage |
| P07 | unit | suppression | `DELETE …` puis rechargement |
| P08 | unit | `pret` | vrai si toutes les obligatoires sont `verifiee`/`a_verifier` |
| P09 | unit | fichier > 10 Mo ou mauvais format | refusé côté front, aucun appel |
| P10 | composant | rendu | libellés, badges, compteur « 2 / 6 », contrôles IA, bouton récapitulatif désactivé / actif |

---

## 7. Questions ouvertes

1. Base d'URL : `/api` ou `/api/v1` (D2) ?
2. `GET /pieces` : une ligne par emprunteur pour les pièces « par emprunteur » ?
3. Champ `periode` (et périodes manquantes) à exposer dans `fichiers[]` pour les puces (D5) ?
4. Format des `alertes` : `{ code, message }` comme `motifs` ?
5. Durée de conservation (D7) ; progression globale (D4) ; route du récapitulatif (D10).
