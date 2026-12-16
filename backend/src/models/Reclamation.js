const mongoose = require('mongoose');

const RECLAMATION_CATEGORIES = [
  'debordement',
  'collecte_manquee',
  'bac_endommage',
  'nuisance',
  'autre',
];
const RECLAMATION_PRIORITES = ['basse', 'normale', 'haute', 'urgente'];
const RECLAMATION_STATUTS = ['deposee', 'en_cours', 'resolue', 'rejetee', 'cloturee'];

const historiqueReclamationSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    ancienStatut: {
      type: String,
      default: null,
    },
    nouveauStatut: {
      type: String,
      required: true,
      enum: RECLAMATION_STATUTS,
    },
    commentaire: {
      type: String,
      trim: true,
      default: '',
    },
    auteurId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { _id: true }
);

const photoReclamationSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
      trim: true,
    },
    originalName: {
      type: String,
      trim: true,
      default: '',
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
      min: 0,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const reclamationSchema = new mongoose.Schema(
  {
    reference: {
      type: String,
      required: [true, 'La référence de la réclamation est obligatoire'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    citoyenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Le citoyen auteur est obligatoire'],
    },
    zoneId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Zone',
    },
    pointCollecteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PointCollecte',
    },
    objet: {
      type: String,
      required: [true, "L'objet de la réclamation est obligatoire"],
      trim: true,
      minlength: [3, "L'objet doit contenir au moins 3 caractères"],
      maxlength: [150, "L'objet ne peut pas dépasser 150 caractères"],
    },
    description: {
      type: String,
      required: [true, 'La description de la réclamation est obligatoire'],
      trim: true,
      minlength: [5, 'La description doit contenir au moins 5 caractères'],
    },
    categorie: {
      type: String,
      enum: {
        values: RECLAMATION_CATEGORIES,
        message: 'Catégorie de réclamation invalide : {VALUE}',
      },
      default: 'autre',
    },
    priorite: {
      type: String,
      enum: {
        values: RECLAMATION_PRIORITES,
        message: 'Priorité de réclamation invalide : {VALUE}',
      },
      default: 'normale',
    },
    statut: {
      type: String,
      enum: {
        values: RECLAMATION_STATUTS,
        message: 'Statut de réclamation invalide : {VALUE}',
      },
      default: 'deposee',
    },
    superviseurId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    agentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    historique: {
      type: [historiqueReclamationSchema],
      default: [],
    },
    photos: {
      type: [photoReclamationSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

reclamationSchema.index({ citoyenId: 1, createdAt: -1 });
reclamationSchema.index({ statut: 1, priorite: 1, createdAt: -1 });

const Reclamation = mongoose.model('Reclamation', reclamationSchema);

module.exports = Reclamation;
