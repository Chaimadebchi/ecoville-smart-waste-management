const mongoose = require('mongoose');

const TOURNEE_PERIODES = ['matin', 'apres_midi', 'nuit'];
const TOURNEE_STATUTS = ['planifiee', 'en_cours', 'terminee', 'annulee'];
const ETAPE_STATUTS = ['en_attente', 'collecte', 'ignore', 'incident'];

const etapeSchema = new mongoose.Schema(
  {
    ordre: {
      type: Number,
      required: [true, "L'ordre de passage est obligatoire"],
      min: [1, "L'ordre doit être >= 1"],
    },
    pointCollecteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PointCollecte',
      required: [true, 'Le point de collecte est obligatoire'],
    },
    statut: {
      type: String,
      enum: {
        values: ETAPE_STATUTS,
        message: "Statut d'étape invalide : {VALUE}",
      },
      default: 'en_attente',
    },
    heurePassage: {
      type: Date,
    },
    quantiteCollecteeKg: {
      type: Number,
      min: [0, 'La quantité collectée doit être >= 0'],
      default: 0,
    },
    commentaire: {
      type: String,
      trim: true,
      default: '',
    },
    validePar: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { _id: true }
);

const correctionSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      default: Date.now,
    },
    auteurId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    motif: {
      type: String,
      required: [true, 'Le motif de correction exceptionnelle est obligatoire'],
      trim: true,
    },
  },
  { _id: true }
);

const tourneeSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Le code de la tournée est obligatoire'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    datePlanifiee: {
      type: Date,
      required: [true, 'La date planifiée est obligatoire'],
    },
    periode: {
      type: String,
      required: [true, 'La période est obligatoire'],
      enum: {
        values: TOURNEE_PERIODES,
        message: 'Période invalide : {VALUE}',
      },
    },
    heureDebutPrevue: {
      type: Date,
      required: [true, "L'heure de début prévue est obligatoire"],
    },
    heureFinPrevue: {
      type: Date,
      required: [true, "L'heure de fin prévue est obligatoire"],
    },
    heureDebutReelle: {
      type: Date,
    },
    heureFinReelle: {
      type: Date,
    },
    zoneId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Zone',
      required: [true, 'La zone est obligatoire'],
    },
    camionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Camion',
      required: [true, 'Le camion est obligatoire'],
    },
    agentIds: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
      ],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Au moins un agent de collecte doit être affecté à la tournée',
      },
    },
    superviseurId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Le superviseur responsable est obligatoire'],
    },
    statut: {
      type: String,
      enum: {
        values: TOURNEE_STATUTS,
        message: 'Statut de tournée invalide : {VALUE}',
      },
      default: 'planifiee',
    },
    chargeEstimeeKg: {
      type: Number,
      min: [0, 'La charge estimée doit être >= 0'],
      default: 0,
    },
    chargeCollecteeKg: {
      type: Number,
      min: [0, 'La charge collectée doit être >= 0'],
      default: 0,
    },
    alerteDepassementCapacite: {
      type: Boolean,
      default: false,
    },
    etapes: {
      type: [etapeSchema],
      default: [],
    },
    correctionsExceptionnelles: {
      type: [correctionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

tourneeSchema.index({ datePlanifiee: 1, periode: 1 });
tourneeSchema.index({ camionId: 1, statut: 1, heureDebutPrevue: 1, heureFinPrevue: 1 });
tourneeSchema.index({ agentIds: 1, statut: 1, heureDebutPrevue: 1, heureFinPrevue: 1 });

const Tournee = mongoose.model('Tournee', tourneeSchema);

module.exports = Tournee;
