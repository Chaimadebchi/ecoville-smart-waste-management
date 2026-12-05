# 2. Architecture globale et organisation des modules

## 2.1 Architecture globale (Pile MERN — Parcours 2)

L'application suit une architecture **3-tiers découplée** de type **MERN** :

```text
+-------------------------------------------------------------------+
|                        FRONTEND (Client Web)                      |
|  React + React Router + Bootstrap + Leaflet (OSM) + Chart.js      |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST API (JSON + JWT)
                                  v
+-------------------------------------------------------------------+
|                        BACKEND (API REST)                         |
|  Node.js + Express.js + Mongoose ODM + bcrypt + JWT + RBAC        |
|  [Routes] -> [Middlewares] -> [Controllers] -> [Services/Models]  |
+---------------------------------+---------------------------------+
                                  | Protocole MongoDB (localhost:27017)
                                  v
+-------------------------------------------------------------------+
|                   BASE DE DONNÉES DOCUMENTAIRE                    |
|        MongoDB Community Server  <--->  MongoDB Compass           |
+-------------------------------------------------------------------+
```

### Décisions architecturales principales

1. **Séparation stricte Frontend / Backend** : Le backend expose une API REST stateless (`/api/...`) consommée par le frontend React. Cela facilite les tests indépendants (Postman, tests d'intégration) et l'évolutivité.
2. **Couche `services` dédiée dans le backend** : Les contrôleurs restent légers (parsing de la requête, appel au service, formatage de la réponse HTTP), tandis que les règles métier complexes (`RG01`–`RG09`), les agrégations et les transactions MongoDB résident dans `services/`.
3. **Gestion centralisée des erreurs** : Une classe `AppError` (dans `utils/`) combinée à un middleware global `errorHandler` garantit des réponses JSON homogènes et évite la fuite de traces internes en production.
4. **Configuration par variables d'environnement** : Aucune clé secrète ni URI de connexion n'est codée en dur (`.env` ignoré par Git, `.env.example` versionné).

---

## 2.2 Organisation modulaire du Backend (`backend/`)

```text
backend/
├── src/
│   ├── config/          # Connexion MongoDB, configuration env, constantes globales
│   ├── models/          # Schémas et modèles Mongoose (index, validateurs, hooks)
│   ├── controllers/     # Gestionnaires HTTP (req, res, next) par domaine fonctionnel
│   ├── routes/          # Définition des endpoints Express et branchement des middlewares
│   ├── middleware/      # Auth JWT, RBAC (authorizeRoles), validation, gestion d'erreurs
│   ├── services/        # Logique métier pure, règles RG01-RG09, transactions MongoDB
│   ├── utils/           # Classes d'erreurs (AppError), helpers (asyncHandler, réponses)
│   ├── app.js           # Configuration de l'application Express (middlewares, routes, erreurs)
│   └── server.js        # Point d'entrée : chargement env, connexion DB, démarrage serveur
├── .env                 # Variables d'environnement locales (non versionné)
├── .env.example         # Modèle des variables d'environnement (versionné)
└── package.json
```

### Modules fonctionnels prévus (phases ultérieures)

- `auth` (connexion, inscription citoyenne, profil)
- `users` & `roles` (gestion des comptes et RBAC)
- `zones`, `points-collecte`, `bacs` (référentiel territorial et matériel)
- `camions`, `maintenances` (gestion du parc et indisponibilités)
- `tournees` (planification, affectation, étapes, exécution)
- `releves`, `alertes`, `parametres-alerte` (remplissage, simulation, alertes)
- `reclamations` (cycle de vie et historique)
- `dashboard`, `rapports`, `notifications` (indicateurs, exports, alertes utilisateurs)

---

## 2.3 Organisation modulaire du Frontend (`frontend/`)

L'architecture cible du frontend React (qui sera initialisée dans une phase ultérieure) suivra le découpage suivant :

```text
frontend/
├── public/
├── src/
│   ├── assets/          # Styles globaux, surcharges Bootstrap, images
│   ├── components/      # Composants réutilisables (Navbar, Sidebar, MapView, Charts, Modals)
│   ├── context/         # Contextes React (AuthContext, NotificationContext)
│   ├── layouts/         # Gabarits par profil (PublicLayout, DashboardLayout)
│   ├── pages/           # Pages par module (Auth, Citoyen, Agent, Superviseur, Admin)
│   ├── routes/          # Routeur React Router + gardes de routes par rôle (ProtectedRoute)
│   ├── services/        # Client HTTP (Axios/Fetch) et appels API typés par ressource
│   └── utils/           # Formatage dates, statuts, constantes, helpers cartographiques
└── package.json
```
