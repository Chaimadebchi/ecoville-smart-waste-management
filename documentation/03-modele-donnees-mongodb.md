# 3. Modèle de données MongoDB & Mongoose

Ce modèle est conçu selon l'**approche documentaire MongoDB** (et non comme une transposition relationnelle SQL). Chaque relation a été arbitrée entre **référence (`ObjectId`)** et **sous-document intégré (`embedded`)** selon trois critères : la fréquence de mise à jour, la taille maximale du document (limite BSON de 16 Mo) et les besoins d'atomicité en lecture/écriture.

---

## 3.1 Arbitrage Embedding vs Referencing

| Relation | Stratégie retenue | Justification technique MongoDB |
|---|---|---|
| `Tournee` → `etapes[]` | **Sous-documents intégrés** | Une tournée comporte un nombre borné d'étapes (quelques dizaines), toujours consultées et ordonnées avec la tournée. L'embedding permet une lecture en une seule requête et une mise à jour atomique d'étape. |
| `Reclamation` → `historique[]` | **Sous-documents intégrés** | Le cycle de vie d'une réclamation génère un historique borné (statuts + commentaires). L'embedding évite les jointures (`$lookup`) à chaque affichage du suivi citoyen. |
| `Camion` → `informationsTechniques` | **Sous-document intégré** | Données descriptives 1-à-1 sans cycle de vie autonome. |
| `PointCollecte` → `Zone` | **Référence `ObjectId`** | Plusieurs dizaines/centaines de points appartiennent à une zone ; les points sont interrogés indépendamment (carte, tournées, index `2dsphere`). |
| `Bac` → `PointCollecte` | **Référence `ObjectId`** | Les bacs évoluent fréquemment (niveau de remplissage, état, disponibilité) sans devoir réécrire le document `PointCollecte`. |
| `Releve` → `Bac` | **Référence `ObjectId`** | Collection à forte croissance (série temporelle de relevés manuels et simulés). L'embedding dans `Bac` risquerait de saturer la limite BSON de 16 Mo. |
| `Maintenance` → `Camion` | **Référence `ObjectId`** | L'historique des maintenances croît dans le temps et possède son propre workflow (`planifiee` → `en_cours` → `terminee`). |
| `Alerte` → `Bac` / `PointCollecte` / `Tournee` | **Références `ObjectId`** | Permet le filtrage global des alertes actives par superviseur et leur clôture indépendante. |
| `User` → `Role` | **Référence `ObjectId`** (+ `roleCode` indexé) | Satisfait `BF04` (gestion des rôles et permissions) tout en permettant un contrôle RBAC rapide. |

---

## 3.2 Schéma détaillé des collections

### 1. `roles`
- `code`: `String`, required, unique, enum: `['citoyen', 'agent', 'superviseur', 'administrateur']`
- `nom`: `String`, required, trim
- `description`: `String`
- `permissions`: `[String]` (ex: `'tournees:read'`, `'tournees:write'`, `'users:manage'`)
- `timestamps`: `createdAt`, `updatedAt`
- **Index** : `{ code: 1 }` (unique)

### 2. `users`
- `nom`: `String`, required, trim
- `prenom`: `String`, required, trim
- `email`: `String`, required, unique, lowercase, trim
- `motDePasse`: `String`, required, select: `false` (haché via `bcrypt`)
- `telephone`: `String`, trim
- `adresse`: `String`, trim
- `roleId`: `ObjectId` (ref: `'Role'`), required
- `roleCode`: `String`, required, enum: `['citoyen', 'agent', 'superviseur', 'administrateur']`
- `statut`: `String`, enum: `['actif', 'inactif', 'suspendu']`, default: `'actif'`
- `profilAgent` *(sous-document optionnel si `roleCode === 'agent'`) :* `{ matricule: String, disponible: Boolean }`
- `timestamps`: `createdAt`, `updatedAt`
- **Index** : `{ email: 1 }` (unique), `{ roleCode: 1, statut: 1 }`

### 3. `zones`
- `code`: `String`, required, unique, uppercase, trim
- `nom`: `String`, required, trim
- `description`: `String`
- `perimetre`: GeoJSON `Polygon` optionnel (`{ type: { type: String, enum: ['Polygon'] }, coordinates: [[[Number]]] }`)
- `actif`: `Boolean`, default: `true`
- `timestamps`: `createdAt`, `updatedAt`
- **Index** : `{ code: 1 }` (unique), `{ actif: 1 }`

### 4. `pointscollecte`
- `code`: `String`, required, unique, uppercase, trim
- `nom`: `String`, required, trim
- `adresse`: `String`, required, trim
- `zoneId`: `ObjectId` (ref: `'Zone'`), required
- `localisation`: `{ type: { type: String, enum: ['Point'], required: true, default: 'Point' }, coordinates: { type: [Number], required: true } }` *(ordre GeoJSON strict : `[longitude, latitude]`)*
- `statut`: `String`, enum: `['actif', 'inactif', 'maintenance']`, default: `'actif'`
- `description`: `String`
- `timestamps`: `createdAt`, `updatedAt`
- **Index** : `{ localisation: '2dsphere' }`, `{ zoneId: 1, statut: 1 }`, `{ code: 1 }` (unique)

### 5. `bacs`
- `code`: `String`, required, unique, uppercase, trim
- `pointCollecteId`: `ObjectId` (ref: `'PointCollecte'`), required
- `type`: `String`, required, enum: `['ordures_menageres', 'recyclable', 'verre', 'organique']`
- `capaciteLitres`: `Number`, required, min: `1`
- `niveauRemplissage`: `Number`, required, min: `0`, max: `100`, default: `0`
- `etat`: `String`, enum: `['operationnel', 'endommage', 'maintenance', 'hors_service']`, default: `'operationnel'`
- `disponible`: `Boolean`, default: `true`
- `dernierReleveAt`: `Date`
- `timestamps`: `createdAt`, `updatedAt`
- **Index** : `{ code: 1 }` (unique), `{ pointCollecteId: 1, etat: 1 }`, `{ niveauRemplissage: -1 }`

### 6. `releves`
- `bacId`: `ObjectId` (ref: `'Bac'`), required
- `pointCollecteId`: `ObjectId` (ref: `'PointCollecte'`), required
- `niveau`: `Number`, required, min: `0`, max: `100`
- `source`: `String`, required, enum: `['manuel', 'simulation', 'collecte']`
- `auteurId`: `ObjectId` (ref: `'User'`) *(optionnel si simulation automatique)*
- `tourneeId`: `ObjectId` (ref: `'Tournee'`) *(renseigné lors d'une collecte)*
- `commentaire`: `String`
- `dateReleve`: `Date`, required, default: `Date.now`
- `timestamps`: `createdAt`, `updatedAt`
- **Index** : `{ bacId: 1, dateReleve: -1 }`, `{ pointCollecteId: 1, dateReleve: -1 }`, `{ dateReleve: -1 }`

### 7. `camions`
- `immatriculation`: `String`, required, unique, uppercase, trim
- `capaciteKg`: `Number`, required, min: `100`
- `etat`: `String`, enum: `['disponible', 'en_tournee', 'en_maintenance', 'hors_service']`, default: `'disponible'`
- `kilometrage`: `Number`, min: `0`, default: `0`
- `informationsTechniques` *(sous-document)* : `{ marque: String, modele: String, annee: Number, carburant: String }`
- `timestamps`: `createdAt`, `updatedAt`
- **Index** : `{ immatriculation: 1 }` (unique), `{ etat: 1 }`

### 8. `maintenances`
- `camionId`: `ObjectId` (ref: `'Camion'`), required
- `type`: `String`, required, enum: `['preventive', 'corrective', 'controle_technique']`
- `dateDebut`: `Date`, required
- `dateFinPrevue`: `Date`
- `dateFinReelle`: `Date`
- `description`: `String`, required
- `cout`: `Number`, min: `0`, default: `0`
- `statut`: `String`, enum: `['planifiee', 'en_cours', 'terminee', 'annulee']`, default: `'planifiee'`
- `creePar`: `ObjectId` (ref: `'User'`), required
- `timestamps`: `createdAt`, `updatedAt`
- **Index** : `{ camionId: 1, statut: 1, dateDebut: -1 }`

### 9. `tournees`
- `code`: `String`, required, unique, uppercase, trim
- `datePlanifiee`: `Date`, required
- `periode`: `String`, required, enum: `['matin', 'apres_midi', 'nuit']`
- `heureDebutPrevue`: `Date`, required
- `heureFinPrevue`: `Date`, required
- `heureDebutReelle`: `Date`
- `heureFinReelle`: `Date`
- `zoneId`: `ObjectId` (ref: `'Zone'`), required
- `camionId`: `ObjectId` (ref: `'Camion'`), required
- `agentIds`: `[{ type: ObjectId, ref: 'User', required: true }]`
- `superviseurId`: `ObjectId` (ref: `'User'`), required
- `statut`: `String`, enum: `['planifiee', 'en_cours', 'terminee', 'annulee']`, default: `'planifiee'`
- `chargeEstimeeKg`: `Number`, min: `0`, default: `0`
- `chargeCollecteeKg`: `Number`, min: `0`, default: `0`
- `alerteDepassementCapacite`: `Boolean`, default: `false`
- `etapes` *(sous-documents intégrés)* :
  - `ordre`: `Number`, required, min: `1`
  - `pointCollecteId`: `ObjectId` (ref: `'PointCollecte'`), required
  - `statut`: `String`, enum: `['en_attente', 'collecte', 'ignore', 'incident']`, default: `'en_attente'`
  - `heurePassage`: `Date`
  - `quantiteCollecteeKg`: `Number`, min: `0`, default: `0`
  - `commentaire`: `String`
  - `validePar`: `ObjectId` (ref: `'User'`)
- `correctionsExceptionnelles` *(traçabilité RG04)* : `[{ date: Date, auteurId: ObjectId, motif: String }]`
- `timestamps`: `createdAt`, `updatedAt`
- **Index** : `{ code: 1 }` (unique), `{ datePlanifiee: 1, periode: 1 }`, `{ camionId: 1, statut: 1, heureDebutPrevue: 1, heureFinPrevue: 1 }`, `{ agentIds: 1, statut: 1, heureDebutPrevue: 1, heureFinPrevue: 1 }`

### 10. `reclamations`
- `reference`: `String`, required, unique, uppercase, trim
- `citoyenId`: `ObjectId` (ref: `'User'`), required
- `zoneId`: `ObjectId` (ref: `'Zone'`)
- `pointCollecteId`: `ObjectId` (ref: `'PointCollecte'`)
- `objet`: `String`, required, trim, maxlength: `150`
- `description`: `String`, required, trim
- `categorie`: `String`, enum: `['debordement', 'collecte_manquee', 'bac_endommage', 'nuisance', 'autre']`, default: `'autre'`
- `priorite`: `String`, enum: `['basse', 'normale', 'haute', 'urgente']`, default: `'normale'`
- `statut`: `String`, enum: `['deposee', 'en_cours', 'resolue', 'rejetee', 'cloturee']`, default: `'deposee'`
- `superviseurId`: `ObjectId` (ref: `'User'`)
- `agentId`: `ObjectId` (ref: `'User'`)
- `historique` *(sous-documents intégrés)* :
  - `date`: `Date`, required, default: `Date.now`
  - `ancienStatut`: `String`
  - `nouveauStatut`: `String`, required
  - `commentaire`: `String`
  - `auteurId`: `ObjectId` (ref: `'User'`), required
- `timestamps`: `createdAt`, `updatedAt`
- **Index** : `{ reference: 1 }` (unique), `{ citoyenId: 1, createdAt: -1 }`, `{ statut: 1, priorite: 1, createdAt: -1 }`

### 11. `parametresalerte`
- `typeBac`: `String`, required, unique, enum: `['global', 'ordures_menageres', 'recyclable', 'verre', 'organique']`
- `seuilAvertissement`: `Number`, required, min: `1`, max: `100`, default: `75`
- `seuilCritique`: `Number`, required, min: `1`, max: `100`, default: `90` *(validateur : `seuilCritique > seuilAvertissement`)*
- `delaiMaxSansCollecteHeures`: `Number`, min: `1`, default: `48`
- `actif`: `Boolean`, default: `true`
- `modifiePar`: `ObjectId` (ref: `'User'`)
- `timestamps`: `createdAt`, `updatedAt`
- **Index** : `{ typeBac: 1 }` (unique)

### 12. `alertes`
- `type`: `String`, required, enum: `['remplissage_eleve', 'debordement', 'bac_endommage', 'depassement_capacite', 'panne_camion']`
- `niveau`: `String`, required, enum: `['info', 'avertissement', 'critique']`
- `message`: `String`, required
- `bacId`: `ObjectId` (ref: `'Bac'`)
- `pointCollecteId`: `ObjectId` (ref: `'PointCollecte'`)
- `tourneeId`: `ObjectId` (ref: `'Tournee'`)
- `camionId`: `ObjectId` (ref: `'Camion'`)
- `statut`: `String`, enum: `['ouverte', 'prise_en_charge', 'cloturee']`, default: `'ouverte'`
- `priseEnChargePar`: `ObjectId` (ref: `'User'`)
- `dateDeclenchement`: `Date`, required, default: `Date.now`
- `dateCloture`: `Date`
- `commentaireResolution`: `String`
- `timestamps`: `createdAt`, `updatedAt`
- **Index** : `{ statut: 1, niveau: 1, dateDeclenchement: -1 }`, `{ bacId: 1, statut: 1 }`

### 13. `notifications`
- `destinataireId`: `ObjectId` (ref: `'User'`), required
- `type`: `String`, required, enum: `['alerte', 'tournee', 'reclamation', 'maintenance', 'systeme']`
- `titre`: `String`, required
- `message`: `String`, required
- `lue`: `Boolean`, default: `false`
- `lienRessource`: `String`
- `timestamps`: `createdAt`, `updatedAt`
- **Index** : `{ destinataireId: 1, lue: 1, createdAt: -1 }`
