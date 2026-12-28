# Comptes de test

Ces comptes existent **uniquement dans la base locale** créée par `npm run dev`.
Site : http://localhost:3100, connexion : http://localhost:3100/auth/login

| Rôle | Email | Mot de passe | Ce que vous y trouvez |
| --- | --- | --- | --- |
| Client | `client@truckgo.tn` | `camion-local` | Une réservation dans chaque état : à négocier, à payer, en route, livrée à noter, annulée |
| Chauffeur | `driver@truckgo.tn` | `camion-local` | Deux camions, des offres à accepter, un trajet en route, des revenus |
| Admin | `admin@truckgo.tn` | `admin-local` | Un dossier chauffeur à valider, des paiements à régler, tous les comptes |

Autres comptes, même mot de passe que le client :

- `walid@truckgo.tn` : chauffeur dont le dossier complet attend l'admin
- `rania@truckgo.tn` : chauffeur en cours d'inscription (2 documents sur 5, pas de camion)
- `karim@`, `nizar@`, `leila@`, `hatem@truckgo.tn` : chauffeurs vérifiés
- `amel@`, `sahel@`, `youssef@`, `carthage@truckgo.tn` : clients

## Essayer tout le parcours

1. **Chauffeur** : Publier un trajet.
2. **Client** (autre navigateur ou fenêtre privée) : Chercher ce trajet, puis Proposer un prix.
3. **Chauffeur** : Accepter l'offre ou répondre avec un autre prix.
4. **Client** : Payer. Le paiement est simulé, aucune carte n'est demandée.
5. **Chauffeur** : Partir, puis Terminer le trajet. Le client suit le camion sur la carte.
6. **Client** : Noter le chauffeur.
7. **Admin** : Paiements, puis enregistrer le règlement.

Pour essayer une annulation : après l'étape 4, le client ou le chauffeur choisit Annuler. Le paiement passe à « Remboursé » ou « Annulé ».

Repartir de zéro : arrêter le site, puis `npm run db:reset`.

Ces mots de passe sont publics et faibles. Ne les utilisez jamais sur une base en ligne.
