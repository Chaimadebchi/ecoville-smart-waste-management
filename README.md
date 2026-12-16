# EcoVille — Smart Urban Waste Management

Application web full-stack **MERN** (**MongoDB, Express.js, React, Node.js**) de gestion intelligente de la collecte des déchets municipaux.  
Elle centralise la cartographie GIS des points de collecte, le suivi du remplissage des bacs, la gestion du parc de camions et de la maintenance, la planification et l'exécution des tournées, les alertes automatiques, les réclamations citoyennes avec photos, les notifications et les rapports statistiques.

---

## Stack technique

| Couche | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, React Router 7, Bootstrap 5.3, Lucide React, Leaflet 1.9 + OpenStreetMap |
| **Backend** | Node.js, Express 5, Mongoose 9, Multer (uploads privés sécurisés) |
| **Base de données** | MongoDB (GeoJSON `2dsphere`, index composés, schémas validés) |
| **Sécurité** | JWT, bcrypt, RBAC (4 rôles), Helmet, CORS, `express-rate-limit` |

---

## Rôles utilisateurs (RBAC)

- **`CITOYEN`** : Inscription publique (`RG07`), consultation de la carte et des points de collecte, dépôt et suivi de ses propres réclamations avec photos, notifications et gestion de profil.
- **`AGENT_COLLECTE`** : Consultation de ses tournées assignées (`/mes-tournees`), carte des étapes, démarrage/validation des étapes terrain, saisie des quantités collectées et clôture de tournée (`RG04`, `RG05`).
- **`SUPERVISEUR`** : Gestion opérationnelle complète — Zones, Points de collecte, Bacs, Cartographie GIS, Camions & Maintenances, Planification des tournées (vue liste + calendrier hebdomadaire), Relevés de remplissage, Alertes automatiques, Réclamations citoyennes (`RG06`), Rapports & export CSV.
- **`ADMINISTRATEUR`** : Gestion des utilisateurs et des rôles (`/utilisateurs`), activation/désactivation de comptes, supervision globale et accès aux diagnostics système.

---

## Fonctionnalités principales

- **Portail public (`/`)** : Page d'accueil citoyenne moderne avec accès connexion et inscription publique (limitée au rôle `CITOYEN`).
- **Données de référence** : CRUD complet des **Zones**, **Points de collecte** (coordonnées GeoJSON) et **Bacs** (type de déchet, capacité, état, taux de remplissage, historique).
- **Cartographie interactive GIS (`/cartographie`)** : Carte Leaflet / OpenStreetMap plein écran, marqueurs colorés par taux de remplissage, filtres dynamiques, légende, popups détaillés et panneau liste.
- **Flotte & Maintenance** : Gestion des **Camions** (`OPERATIONNEL`, `EN_MAINTENANCE`, `HORS_SERVICE`) et historique des **Maintenances** synchronisé avec la disponibilité des véhicules (`RG02`).
- **Tournées & Exécution** : Planification avec calendrier hebdomadaire, affectation camion/agents sans chevauchement (`RG01`), contrôle de charge par rapport à la capacité du camion (`RG03`), étapes ordonnées sur carte, exécution terrain et remise à zéro automatique des bacs (`RG04`, `RG05`).
- **Suivi, Alertes & Réclamations** : Relevés manuels/simulés, seuils configurables et génération/escalade automatique d'alertes (`avertissement` → `critique`), réclamations citoyennes avec pièces jointes photo protégées et workflow tracé (`RG06`), notifications in-app persistantes.
- **Rapports & Export CSV** : Tableaux de bord par rôle, agrégations statistiques multi-modules et export CSV (UTF-8 BOM).
- **Profil personnel (`/profil`)** : Mise à jour des informations personnelles, photo de profil (avatar privé stocké hors MongoDB) et changement de mot de passe sécurisé pour les 4 rôles.

---

## Structure du projet

```text
gestion-collecte-dechets/
├── backend/
│   ├── src/
│   │   ├── config/          # Connexion MongoDB, env, seeds (rôles, seuils d'alertes, démo C.4/C.5)
│   │   ├── controllers/     # Contrôleurs Express
│   │   ├── middlewares/     # Auth JWT, RBAC, Multer, gestion d'erreurs, rate limiting
│   │   ├── models/          # Schémas Mongoose (User, Role, Zone, PointCollecte, Bac, Camion, ...)
│   │   ├── routes/          # Routes API REST (/api/...)
│   │   ├── services/        # Logique métier et règles RG01–RG09
│   │   ├── app.js           # Configuration Express
│   │   └── server.js        # Point d'entrée serveur (port 5000)
│   ├── tests/               # Tests end-to-end (phase6.e2e.test.js)
│   ├── uploads/             # Fichiers privés (photos de réclamations, avatars) — hors Git
│   └── .env.example
├── frontend/
│   ├── public/images/       # Ressources visuelles locales
│   ├── src/
│   │   ├── components/      # Composants réutilisables (Sidebar, Header, EcoMap, UserAvatar, ...)
│   │   ├── config/          # Navigation centralisée par rôle
│   │   ├── context/         # AuthContext (JWT + profil utilisateur)
│   │   ├── pages/           # Pages React (Landing, Dashboards, CRUD, GIS, Tournées, Profil, ...)
│   │   ├── services/        # Appels API centralisés
│   │   └── utils/           # Utilitaires GeoJSON, formatage, statuts
│   └── .env.example
└── documentation/           # Cahier technique, modèles, règles métier, collections Postman, guide PDF
```

---

## Prérequis

- **Node.js** `v18+` (testé avec Node 20/22) et **npm**
- **MongoDB Community Server** en cours d'exécution localement sur `127.0.0.1:27017`
- **MongoDB Compass** (optionnel, pour inspecter la base `gestion_collecte_dechets`)

---

## Installation et démarrage rapide

### 1. Démarrer MongoDB

Vérifiez que le service local MongoDB est actif (sous Windows) :

```powershell
net start MongoDB
```

### 2. Configurer et lancer le Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

*(Sous Linux/macOS : `cp .env.example .env`)*

Éditez `backend/.env` et renseignez un `JWT_SECRET` robuste (au moins 16 caractères) :

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/gestion_collecte_dechets
CORS_ORIGIN=http://localhost:5173
JWT_SECRET=remplacer_par_un_secret_long_et_aleatoire
JWT_EXPIRES_IN=1d
```

Puis démarrez l'API :

```powershell
npm run dev
```

*(Ou `npm start` sans mode watch.)*  
Au démarrage, le serveur initialise automatiquement les 4 rôles (`seedRoles.js`) et les paramètres d'alertes par défaut (`seedAlertParams.js`).

- API disponible sur : `http://localhost:5000`
- Vérification santé + MongoDB : `GET http://localhost:5000/api/health`

### 3. Configurer et lancer le Frontend

Dans un second terminal :

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Le fichier `frontend/.env` contient par défaut :

```env
VITE_API_URL=http://localhost:5000/api
```

- Application disponible sur : `http://localhost:5173`

> **Note Windows PowerShell :** si l'exécution de `npm` est bloquée par la politique d'exécution PowerShell, utilisez `npm.cmd` (ex. `npm.cmd install`, `npm.cmd run dev`, `npm.cmd run build`).

---

## Données de démonstration (optionnel)

Un script idempotent permet de pré-remplir des agents, camions, maintenances et une tournée de démonstration :

```powershell
cd backend
node src/config/seedDemoC4C5.js
```

---

## Vérification, build et tests

- **Build de production Frontend :**
  ```powershell
  cd frontend
  npm run build
  ```
- **Tests E2E Phase 6 (Backend en cours d'exécution sur le port 5000) :**
  ```powershell
  cd backend
  node tests/phase6.e2e.test.js
  ```
- **Collections Postman** disponibles dans `documentation/` :
  - `documentation/postman-collection.json`
  - `documentation/postman-phase3-auth-rbac.json`
  - `documentation/postman-phase4-donnees-base.json`
  - `documentation/postman-phase5-operations.json`

---

## Documentation du projet

- [Analyse fonctionnelle et acteurs](documentation/01-analyse-fonctionnelle-et-acteurs.md)
- [Architecture et modules](documentation/02-architecture-et-modules.md)
- [Modèle de données MongoDB](documentation/03-modele-donnees-mongodb.md)
- [Règles métier et sécurité](documentation/04-regles-metier-et-securite.md)
