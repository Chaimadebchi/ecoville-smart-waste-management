const mongoose = require('mongoose');

const PARAM_BAC_TYPES = ['global', 'ordures_menageres', 'recyclable', 'verre', 'organique'];

const parametreAlerteSchema = new mongoose.Schema(
  {
    typeBac: {
      type: String,
      required: [true, 'Le type de bac est obligatoire'],
      unique: true,
      enum: {
        values: PARAM_BAC_TYPES,
        message: 'Type de paramètre alerte invalide : {VALUE}',
      },
    },
    seuilAvertissement: {
      type: Number,
      required: true,
      min: [1, "Le seuil d'avertissement doit être >= 1"],
      max: [100, "Le seuil d'avertissement doit être <= 100"],
      default: 75,
    },
    seuilCritique: {
      type: Number,
      required: true,
      min: [1, 'Le seuil critique doit être >= 1'],
      max: [100, 'Le seuil critique doit être <= 100'],
      default: 90,
      validate: {
        validator: function validateCriticalThreshold(value) {
          return value > this.seuilAvertissement;
        },
        message: "Le seuil critique doit être strictement supérieur au seuil d'avertissement.",
      },
    },
    delaiMaxSansCollecteHeures: {
      type: Number,
      min: [1, 'Le délai maximum sans collecte doit être >= 1 heure'],
      default: 48,
    },
    actif: {
      type: Boolean,
      default: true,
    },
    modifiePar: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    collection: 'parametresalerte',
  }
);

const ParametreAlerte = mongoose.model('ParametreAlerte', parametreAlerteSchema);

module.exports = ParametreAlerte;
