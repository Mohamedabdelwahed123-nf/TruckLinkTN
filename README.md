# TruckGo

Place de marché du transport routier de marchandises en Tunisie. Les chauffeurs publient leurs trajets, les clients réservent la place libre et négocient le prix.

## Démarrer

Node.js 24 suffit. Aucune base de données à installer.

```bash
npm install
npm run dev
```

Le site s'ouvre sur http://localhost:3100 avec une base PostgreSQL locale et des données de démonstration. Les comptes sont dans [docs/COMPTES.md](docs/COMPTES.md).

`npm run dev` ne lit jamais la base distante indiquée dans `.env` ou `.env.local`.

La base d'aperçu est sur Neon (`neon.ts`). `neon deploy` écrit son adresse dans `.env.local`, qui passe avant `.env` pour `npm start`, `npm run dev:remote` et Prisma. `npx tsx scripts/seed-preview.ts` y crée les tables et les données de démonstration, une seule fois.

## Ce que fait le projet

- **Client** : cherche un camion par ville, date, poids et type ; réserve au prix affiché ou propose le sien ; paie ; suit le trajet sur la carte ; note le chauffeur.
- **Chauffeur** : envoie ses documents et ajoute son camion ; publie ses trajets une fois vérifié ; négocie ; démarre et termine ses trajets ; suit ses revenus.
- **Admin** : vérifie les chauffeurs ; gère les comptes ; suit les réservations ; enregistre les règlements.

TruckGo garde 5 % de chaque prix convenu. Une place est réservée dès l'accord. Les numéros de téléphone sont échangés après le paiement.

Règles utiles à connaître :

- Le client et le chauffeur peuvent annuler jusqu'au départ. Un paiement déjà fait est alors remboursé en totalité.
- Un document validé ne peut plus être remplacé par le chauffeur. L'admin peut retirer une validation, ce qui annule les trajets encore ouverts.
- Un camion ajouté plus tard, ou dont le numéro, le type ou la charge change, doit être validé par l'admin.
- Une contre-offre reste entre 20 % du prix demandé et ce prix.
- Changer de mot de passe déconnecte les autres appareils.

## Commandes

| Commande | Effet |
| --- | --- |
| `npm run dev` | Base locale, données de démonstration et site sur le port 3100 |
| `npm run db:reset` | Recrée la base locale (arrêter le site avant) |
| `npm test` | Tests unitaires et tests d'intégration sur une base en mémoire |
| `npm run test:coverage` | Les mêmes, avec la couverture |
| `npm run build && npm run test:e2e` | Parcours complets dans un navigateur, sur une base séparée |
| `npm run typecheck`, `npm run lint` | Types et règles de code |

## Organisation

```
src/core/domain      Règles métier pures : prix, négociation, états, distances
src/server/services  Écritures : vérifient le rôle, la propriété et les données
src/server/queries   Lectures, limitées à ce que chaque rôle peut voir
src/server/actions   Points d'entrée appelés par l'interface
src/components       Interface, rangée par sujet
src/app              Pages : site public, client, chauffeur, admin
scripts              Démarrage local et données de démonstration
e2e                  Tests dans le navigateur
```

Next.js 16, React 19, Prisma 7, NextAuth 4, Tailwind CSS 4, Vitest et Playwright.

## Avant une mise en production

- Brancher un vrai prestataire de paiement : le paiement en ligne est simulé.
- Relier un espace Vercel Blob **privé** au projet : sans lui, les documents vont sur le disque local, que Vercel ne garde pas.
- Remplacer le suivi estimé (heure de départ et distance) par une position GPS si besoin.
- Partager la limite de tentatives de connexion entre serveurs : elle est en mémoire.
- Faire rédiger les conditions et la politique de confidentialité : les textes actuels sont des modèles.
- Générer un nouveau `NEXTAUTH_SECRET` et supprimer tout compte de test de la base en ligne.
