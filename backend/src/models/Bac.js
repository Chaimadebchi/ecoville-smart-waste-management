const mongoose = require('mongoose');

const BAC_TYPES = ['ordures_menageres', 'recyclable', 'verre', 'organique'];
const BAC_ETATS = ['operationnel', 'endommage', 'maintenance', 'hors_service'];

const bacSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Le code du bac est obligatoire'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, 'Le code doit contenir au moins 2 caractères'],
      maxlength: [30, 'Le code ne peut pas dépasser 30 caractères'],
    },
    pointCollecteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PointCollecte',
      required: [true, 'Le point de collecte est obligatoire'],
    },
    type: {
      type: String,
      required: [true, 'Le type de bac est obligatoire'],
      enum: {
        values: BAC_TYPES,
        message: 'Type de bac invalide : {VALUE}',
      },
    },
    capaciteLitres: {
      type: Number,
      required: [true, 'La capacité en litres est obligatoire'],
      min: [1, 'La capacité doit être supérieure à 0'],
    },
    niveauRemplissage: {
      type: Number,
      required: true,
      min: [0, 'Le niveau de remplissage doit être >= 0'],
      max: [100, 'Le niveau de remplissage doit être <= 100'],
      default: 0,
    },
    etat: {
      type: String,
      enum: {
        values: BAC_ETATS,
        message: 'État de bac invalide : {VALUE}',
      },
      default: 'operationnel',
    },
    disponible: {
      type: Boolean,
      default: true,
    },
    emplacementPrecision: {
      type: String,
      trim: true,
      default: '',
    },
    dernierReleveAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

bacSchema.index({ pointCollecteId: 1, etat: 1 });
bacSchema.index({ niveauRemplissage: -1 });

const Bac = mongoose.model('Bac', bacSchema);

module.exports = Bac;
