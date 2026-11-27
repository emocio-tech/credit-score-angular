# credit-score-angular

Front-end Angular d'une **demande de crédit assistée par IA** (parcours emprunteur). L'emprunteur est guidé en trois étapes, et le courtier reçoit un dossier pré-rempli, cohérent et prêt à être présenté aux banques.

## Ce que fait le projet

| Étape | Route | Description |
|-------|-------|-------------|
| 1. Projet | `/demande/projet` | Chat avec un assistant IA : l'emprunteur décrit librement son projet (type de crédit, prix du bien, apport, revenus…). Les données sont extraites et affichées en temps réel dans le panneau « Votre dossier » (frais de notaire estimés, besoin de financement). L'historique du chat est conservé en session storage. |
| 2. Pièces justificatives | `/demande/pieces` | Dépôt des pièces (PDF, JPG, photo), statut par pièce (« Vérifié », « Incomplet », « À fournir »), contrôles IA (cohérence des revenus, détection de prélèvements récurrents). |
| 3. Récapitulatif | `/demande/recapitulatif` | Taux d'endettement vs plafond de 35 %, mensualité estimée, points d'attention, cases à cocher obligatoires puis envoi du dossier au courtier. |

Le système ne transmet jamais le dossier directement aux banques : le courtier le relit et le valide avant tout envoi.

Documentation détaillée dans [docs/](docs/) : [spécification](docs/specification.md), [plan d'implémentation](docs/plan-implementation.md), specs d'API ([chat](docs/chat/spec-api-chat-credit.md), [pièces](docs/files/spec-api-pieces-justificatives.md)) et maquettes de design.

## Stack

Angular 22 (composants standalone, routes lazy-loaded), RxJS, SCSS. Tests avec Vitest + jsdom.

## Prérequis

- Node.js et npm
- Le **back-end** de l'API sur `http://localhost:8080` (voir ci-dessous)

## Lancer le projet

```bash
npm install
npm start
```

L'application est disponible sur <http://localhost:4200> (redirection vers `/demande/projet`).

Autres commandes :

| Commande | Effet |
|----------|-------|
| `npm run start:prod` | Serveur de dev avec la configuration production |
| `npm run build` / `npm run build:prod` | Build de l'application |
| `npm run lint` / `npm run lint:fix` | Lint |
| `npm run format` / `npm run format:check` | Prettier |

### Connexion au back-end

Le serveur de dev redirige les appels `/api` vers `http://localhost:8080` via [proxy.conf.json](proxy.conf.json) (pas de problème CORS). Le chat et les pièces justificatives utilisent cette URL relative `/api` (`chatApiUrl` dans [src/environments/environment.ts](src/environments/environment.ts)). Sans back-end démarré, les appels API échoueront.

Pour changer le port ou l'hôte du back-end, modifier `target` dans `proxy.conf.json`.

## Tester le projet

```bash
npm test                 # tests en mode interactif / watch
npm run test:ci          # exécution unique (CI)
npm run test:coverage    # avec rapport de couverture
```

Les tests unitaires (`*.spec.ts`) couvrent notamment le store de conversation, la page de chat, la page des pièces et le contrôle IA.
