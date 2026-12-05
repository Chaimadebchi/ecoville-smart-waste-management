# Gestion de la collecte des déchets d'une municipalité

Application web MERN (**MongoDB, Express.js, React, Node.js**) permettant de centraliser la planification, l'exécution, le suivi des tournées de collecte, l'état des bacs, le parc de camions et les réclamations citoyennes.

## Structure du projet

```text
gestion-collecte-dechets/
├── backend/          # API REST Express.js + Mongoose
├── frontend/         # Application React (préparée pour les phases suivantes)
└── documentation/    # Conception technique, modèle MongoDB, règles métier, collection Postman
```

## Prérequis

- **Node.js** (v18+ recommandé) et **npm**
- **MongoDB Community Server** en cours d'exécution localement (`127.0.0.1:27017`)
- **MongoDB Compass** (optionnel, pour visualiser la base)
- **Git**

## Lancer le backend

1. Aller dans le dossier `backend` :
   ```bash
   cd backend
   ```
2. Installer les dépendances :
   ```bash
   npm install
   ```
3. Configurer les variables d'environnement :
   ```bash
   cp .env.example .env
   ```
   *(Sous Windows PowerShell : `Copy-Item .env.example .env`)*
4. Vérifier que le service **MongoDB** est démarré localement, puis lancer le serveur :
   ```bash
   npm run dev
   ```
   Ou en mode standard :
   ```bash
   npm start
   ```

## Tester les endpoints

- `GET http://localhost:5000/` — Vérification de l'API racine
- `GET http://localhost:5000/api/health` — Vérification du serveur Express et du ping réel vers MongoDB
- Collection Postman prête à importer : `documentation/postman-collection.json`
