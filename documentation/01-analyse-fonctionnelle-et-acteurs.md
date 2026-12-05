# 1. Analyse fonctionnelle et acteurs

Ce document synthétise l'analyse du cahier des charges (*Projet S22 — Gestion de la collecte des déchets d'une municipalité*) pour cadrer la conception technique de la plateforme.

## 1.1 Acteurs et matrice des responsabilités (principe du moindre privilège)

| Acteur | Description | Responsabilités principales | Accès aux données |
|---|---|---|---|
| **Citoyen** | Utilisateur externe de la plateforme (compte créé via l'inscription publique). | S'inscrire, s'authentifier, consulter les informations publiques prévues (calendrier/points), déposer une réclamation et suivre son état. | Uniquement ses propres réclamations, son profil et les données publiques. |
| **Agent de collecte** | Personnel opérationnel chargé des collectes sur le terrain. | Consulter les tournées qui lui sont affectées, visualiser les points, valider l'exécution des étapes, saisir des relevés de remplissage, signaler une panne ou un incident. | Uniquement ses tournées affectées, les points/bacs associés et ses relevés. |
| **Superviseur** | Responsable de l'organisation et du suivi du service municipal. | Gérer les zones, points de collecte, bacs, camions et maintenances ; planifier les tournées et affecter les ressources ; suivre et traiter les alertes et réclamations ; consulter les tableaux de bord et rapports. | Ensemble des données opérationnelles du service. |
| **Administrateur** | Responsable technique et fonctionnel de la plateforme. | Gérer les utilisateurs, les rôles et autorisations, les paramètres globaux (seuils d'alerte, simulation de capteurs) et superviser l'accès au système. | Accès complet d'administration et d'audit. |

> **Contrainte de sécurité (RG07)** : L'inscription publique crée **exclusivement** un compte de type `Citoyen`. Aucun rôle privilégié ne peut être sélectionné lors de l'inscription.

---

## 1.2 Cartographie des besoins fonctionnels (BF01 à BF27)

| Domaine | Références | Capacités couvertes |
|---|---|---|
| **Authentification & RBAC** | `BF01`, `BF02`, `BF03`, `BF04` | Connexion/déconnexion sécurisée, inscription citoyenne, gestion des comptes utilisateurs, attribution des rôles et contrôle d'accès par rôle. |
| **Territoire & Équipements** | `BF05`, `BF06`, `BF07`, `BF08`, `BF09` | Gestion des zones municipales, des points de collecte, des bacs (type, capacité, état, disponibilité), géolocalisation (lat/lng GeoJSON) et carte interactive Leaflet + OpenStreetMap. |
| **Parc de véhicules** | `BF10`, `BF11` | Gestion des camions (caractéristiques, capacité, état opérationnel) et suivi des opérations de maintenance. |
| **Tournées de collecte** | `BF12`, `BF13`, `BF14`, `BF15`, `BF16` | Planification par date et période, affectation des camions et agents selon disponibilités, définition et ordonnancement des étapes, consultation agent et suivi d'exécution. |
| **Remplissage & Alertes** | `BF17`, `BF18`, `BF19` | Enregistrement des relevés de remplissage (manuel ou simulé), détection automatique selon seuils configurés, génération, prise en charge et clôture des alertes. |
| **Réclamations citoyennes** | `BF20`, `BF21`, `BF22` | Dépôt par le citoyen, suivi du statut, qualification, affectation, mise à jour et clôture par le superviseur. |
| **Pilotage & Transverse** | `BF23`, `BF24`, `BF25`, `BF26`, `BF27` | Historique et traçabilité des opérations, tableaux de bord adaptés au rôle, rapports/statistiques, recherche et filtrage avancés, notifications ciblées. |

> **Conformité future** : La grille officielle `BF01–BF36` pourra être rapprochée lors de la revue de conformité finale sans remettre en cause l'architecture définie ici.

---

## 1.3 Exigences non fonctionnelles structurantes

- **Sécurité** : Mots de passe hachés (`bcrypt`), authentification par jeton (`JWT`), contrôle d'accès côté serveur (`RBAC`), validation stricte des entrées, protection contre les injections NoSQL, XSS et CSRF selon le mode de transport du jeton.
- **Fiabilité et intégrité** : Double validation (couche applicative + schémas Mongoose), vérification d'intégrité référentielle avant suppression/liaison, et utilisation des **transactions MongoDB** pour les opérations multi-documents atomiques (ex. : validation d'étape de tournée + remise à niveau des bacs + création des relevés).
- **Performance** : Pagination serveur, filtrage indexé sur les collections volumineuses (`Releves`, `Alertes`, `Reclamations`, `Tournees`), index géospatial `2dsphere` pour les points de collecte.
- **Cartographie** : Attribution OpenStreetMap obligatoire sur la carte Leaflet et respect des conditions d'utilisation du fournisseur de tuiles.
- **Traçabilité** : Horodatage systématique (`timestamps`) et journalisation de l'utilisateur responsable sur les changements de statut sensibles (`RG09`).
