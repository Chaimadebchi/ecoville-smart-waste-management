/**
 * Seed idempotent de démonstration pour C.4 (Camions & Maintenances) et C.5 (Tournées & Agents).
 * Ne supprime jamais de données existantes et évite les doublons par code / email / immatriculation.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Role = require('../models/Role');
const User = require('../models/User');
const Zone = require('../models/Zone');
const PointCollecte = require('../models/PointCollecte');
const Camion = require('../models/Camion');
const Maintenance = require('../models/Maintenance');
const Tournee = require('../models/Tournee');
const { ROLES } = require('../constants/roles');

async function seedDemoC4C5() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/gestion_collecte_dechets';
  await mongoose.connect(mongoUri);

  const agentRole = await Role.findOne({ code: ROLES.AGENT_COLLECTE });
  if (!agentRole) throw new Error('Rôle AGENT_COLLECTE introuvable.');

  const superviseur = await User.findOne({ email: 'superviseur@municipalite.tn' });
  const admin = await User.findOne({ email: 'admin@municipalite.tn' });
  const creatorId = superviseur?._id || admin?._id;
  if (!creatorId) throw new Error('Aucun compte superviseur/admin trouvé.');

  // 1. Agents de collecte (idempotent)
  const agentsSeed = [
    {
      nom: 'Ben Ali',
      prenom: 'Sami',
      email: 'agent1@municipalite.tn',
      motDePasse: 'Agent@2025!',
      roleId: agentRole._id,
      profilAgent: { matricule: 'AGT-001', disponible: true },
    },
    {
      nom: 'Trabelsi',
      prenom: 'Youssef',
      email: 'agent2@municipalite.tn',
      motDePasse: 'Agent@2025!',
      roleId: agentRole._id,
      profilAgent: { matricule: 'AGT-002', disponible: true },
    },
  ];

  const createdAgents = [];
  for (const data of agentsSeed) {
    let user = await User.findOne({ email: data.email });
    if (!user) {
      user = await User.create(data);
      console.log('Agent créé :', user.email);
    }
    createdAgents.push(user);
  }

  // 2. Camions de démonstration (idempotent)
  const camionsSeed = [
    {
      immatriculation: '214 TU 1001',
      capaciteKg: 5000,
      etat: 'disponible',
      kilometrage: 42500,
      informationsTechniques: {
        marque: 'Isuzu',
        modele: 'NPR Benne Tasseuse',
        annee: 2022,
        carburant: 'Diesel',
      },
    },
    {
      immatriculation: '214 TU 1002',
      capaciteKg: 7500,
      etat: 'disponible',
      kilometrage: 31200,
      informationsTechniques: {
        marque: 'Iveco',
        modele: 'Eurocargo Collecte',
        annee: 2023,
        carburant: 'Diesel',
      },
    },
    {
      immatriculation: '214 TU 1003',
      capaciteKg: 4000,
      etat: 'en_maintenance',
      kilometrage: 88900,
      informationsTechniques: {
        marque: 'Renault Trucks',
        modele: 'D Wide',
        annee: 2020,
        carburant: 'GNV',
      },
    },
  ];

  const createdCamions = [];
  for (const data of camionsSeed) {
    let camion = await Camion.findOne({ immatriculation: data.immatriculation });
    if (!camion) {
      camion = await Camion.create(data);
      console.log('Camion créé :', camion.immatriculation);
    }
    createdCamions.push(camion);
  }

  // 3. Maintenance en cours sur 214 TU 1003 (idempotent)
  const camionMaint = createdCamions[2];
  const existingMaint = await Maintenance.findOne({
    camionId: camionMaint._id,
    statut: 'en_cours',
  });
  if (!existingMaint) {
    const now = new Date();
    const inThreeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    await Maintenance.create({
      camionId: camionMaint._id,
      type: 'corrective',
      dateDebut: now,
      dateFinPrevue: inThreeDays,
      description: 'Révision vérin hydraulique benne tasseuse (donnée démo)',
      cout: 1250,
      statut: 'en_cours',
      creePar: creatorId,
    });
    console.log('Maintenance démo créée pour :', camionMaint.immatriculation);
  }

  // 4. Tournée planifiée sur la zone existante de Tunis (idempotent)
  const zone = await Zone.findOne({ actif: true });
  const points = zone ? await PointCollecte.find({ zoneId: zone._id }).sort({ code: 1 }) : [];
  if (zone && points.length > 0) {
    const existingTour = await Tournee.findOne({ code: 'TRN-TUN-DEMO-01' });
    if (!existingTour) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const debut = new Date(tomorrow);
      debut.setHours(8, 0, 0, 0);
      const fin = new Date(tomorrow);
      fin.setHours(12, 0, 0, 0);

      await Tournee.create({
        code: 'TRN-TUN-DEMO-01',
        datePlanifiee: debut,
        periode: 'matin',
        heureDebutPrevue: debut,
        heureFinPrevue: fin,
        zoneId: zone._id,
        camionId: createdCamions[0]._id,
        agentIds: [createdAgents[0]._id],
        superviseurId: creatorId,
        chargeEstimeeKg: 420,
        alerteDepassementCapacite: false,
        etapes: points.map((pt, idx) => ({
          ordre: idx + 1,
          pointCollecteId: pt._id,
          statut: 'en_attente',
        })),
      });
      console.log('Tournée démo créée : TRN-TUN-DEMO-01');
    }
  }

  await mongoose.disconnect();
  console.log('Seed C.4/C.5 terminé avec succès.');
}

seedDemoC4C5().catch((err) => {
  console.error('Erreur seed C.4/C.5 :', err);
  process.exit(1);
});
