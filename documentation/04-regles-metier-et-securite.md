# 4. Règles métier et sécurité à appliquer dans le Backend

Les règles suivantes devront être implémentées dans la couche `services/` et les `middleware/` du backend afin de garantir l'intégrité opérationnelle et la conformité au cahier des charges.

## 4.1 Règles de gestion opérationnelles (RG01 – RG09)

| Réf. | Règle métier | Implémentation backend prévue |
|---|---|---|
| **RG01** | **Disponibilité des ressources** : Un camion ou un agent ne peut pas être affecté à deux tournées qui se chevauchent. | Avant création/modification d'une tournée (`statut` dans `['planifiee', 'en_cours']`), requête MongoDB vérifiant l'absence de chevauchement temporel (`heureDebutPrevue < autreFin && heureFinPrevue > autreDebut`) sur `camionId` et `agentIds`. |
| **RG02** | **État du camion** : Un camion en maintenance ou déclaré hors service ne peut pas être affecté à une tournée. | Vérifier `camion.etat` (rejeter si `'en_maintenance'` ou `'hors_service'`) et vérifier l'absence de maintenance `'en_cours'` ou `'planifiee'` sur le créneau de la tournée. |
| **RG03** | **Capacité du camion** : Signaler un risque de dépassement lorsque la charge estimée ou collectée dépasse la capacité du camion. | Comparer `chargeEstimeeKg` et `chargeCollecteeKg` à `camion.capaciteKg`. Si dépassement, positionner `alerteDepassementCapacite = true` et générer automatiquement une `Alerte` de type `'depassement_capacite'`. |
| **RG04** | **Tournée terminée** : Une tournée clôturée (`statut === 'terminee'`) n'est plus modifiable dans le flux normal. | Bloquer toute mutation standard par HTTP `409 Conflict` / `403`. Toute correction exceptionnelle est réservée à un profil autorisé (`superviseur`/`administrateur`), requiert un motif et est ajoutée dans `correctionsExceptionnelles`. |
| **RG05** | **Collecte d'un point** : Lorsqu'une collecte est confirmée pour un point, les bacs concernés sont remis à `0` (ou valeur opérationnelle) et les relevés sont historisés. | Exécution dans une **transaction MongoDB (`session.withTransaction`)** : mise à jour de l'étape de tournée, mise à jour de `Bac.niveauRemplissage = 0` + `dernierReleveAt`, et insertion de documents `Releve` avec `source: 'collecte'`. |
| **RG06** | **Cycle de vie d'une réclamation** : Suivi d'un workflow contrôlé (`deposee` → `en_cours` → `resolue` / `rejetee` → `cloturee`). | Validation d'une matrice de transitions autorisées côté service ; chaque transition ajoute obligatoirement une entrée dans `reclamation.historique`. |
| **RG07** | **Inscription publique** : Toute inscription publique crée exclusivement un compte `Citoyen`. | Le contrôleur d'inscription ignore tout champ `role` / `roleId` éventuellement envoyé dans le corps de requête et force le rôle `citoyen`. |
| **RG08** | **Cohérence géographique** : Un point de collecte doit être rattaché à une zone active et disposer de coordonnées GeoJSON valides `[longitude, latitude]`. | Vérifier l'existence et le statut actif de `zoneId`, valider `longitude ∈ [-180, 180]` et `latitude ∈ [-90, 90]`. |
| **RG09** | **Traçabilité** : Les changements importants de statut et opérations sensibles sont datés et associés à l'utilisateur responsable. | `timestamps` Mongoose + champs d'audit (`auteurId`, `validePar`, `priseEnChargePar`, `creePar`, `historique[]`). |

---

## 4.2 Règles de sécurité applicative

1. **Hachage des mots de passe** : `bcrypt` (coût >= 10) dans un hook Mongoose `pre('save')` ou service dédié ; champ `motDePasse` exclu par défaut des requêtes (`select: false`).
2. **Authentification JWT & RBAC** :
   - Middleware `authenticate` vérifiant la validité du jeton Bearer et le statut `actif` de l'utilisateur.
   - Middleware `authorizeRoles(...rolesAutorises)` appliquant le principe du moindre privilège sur chaque route.
   - Cloisonnement strict des données : un citoyen ne peut lire/modifier que les ressources dont `citoyenId === req.user.id`.
3. **Validation et durcissement HTTP** :
   - Validation des payloads et des `ObjectId` avant requête Mongoose.
   - En-têtes de sécurité (`helmet`), CORS restreint à l'origine frontend configurée, limitation de taille JSON.
