const mongoose = require('mongoose');

const ALERTE_TYPES = [
  'remplissage_eleve',
  'debordement',
  'bac_endommage',
  'depassement_capacite',
  'panne_camion',
];
const ALERTE_NIVEAUX = ['info', 'avertissement', 'critique'];
const ALERTE_STATUTS = ['ouverte', 'prise_en_charge', 'cloturee'];

const alerteSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: [true, "Le type d'alerte est obligatoire"],
      enum: {
        values: ALERTE_TYPES,
        message: "Type d'alerte invalide : {VALUE}",
      },
    },
    niveau: {
      type: String,
      required: [true, "Le niveau d'alerte est obligatoire"],
      enum: {
        values: ALERTE_NIVEAUX,
        message: "Niveau d'alerte invalide : {VALUE}",
      },
    },
    message: {
      type: String,
      required: [true, "Le message d'alerte est obligatoire"],
      trim: true,
    },
    bacId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bac',
    },
    pointCollecteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PointCollecte',
    },
    tourneeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tournee',
    },
    camionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Camion',
    },
    statut: {
      type: String,
      enum: {
        values: ALERTE_STATUTS,
        message: "Statut d'alerte invalide : {VALUE}",
      },
      default: 'ouverte',
    },
    priseEnChargePar: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    dateDeclenchement: {
      type: Date,
      required: true,
      default: Date.now,
    },
    dateCloture: {
      type: Date,
    },
    commentaireResolution: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

alerteSchema.index({ statut: 1, niveau: 1, dateDeclenchement: -1 });
alerteSchema.index({ bacId: 1, statut: 1 });

const Alerte = mongoose.model('Alerte', alerteSchema);

module.exports = Alerte;
