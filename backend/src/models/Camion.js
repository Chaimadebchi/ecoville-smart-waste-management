const mongoose = require('mongoose');

const CAMION_ETATS = ['disponible', 'en_tournee', 'en_maintenance', 'hors_service'];

const camionSchema = new mongoose.Schema(
  {
    immatriculation: {
      type: String,
      required: [true, "L'immatriculation du camion est obligatoire"],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [3, "L'immatriculation doit contenir au moins 3 caractères"],
      maxlength: [30, "L'immatriculation ne peut pas dépasser 30 caractères"],
    },
    capaciteKg: {
      type: Number,
      required: [true, 'La capacité en kg est obligatoire'],
      min: [100, 'La capacité doit être d’au moins 100 kg'],
    },
    etat: {
      type: String,
      enum: {
        values: CAMION_ETATS,
        message: 'État de camion invalide : {VALUE}',
      },
      default: 'disponible',
    },
    kilometrage: {
      type: Number,
      min: [0, 'Le kilométrage doit être >= 0'],
      default: 0,
    },
    informationsTechniques: {
      marque: { type: String, trim: true, default: '' },
      modele: { type: String, trim: true, default: '' },
      annee: { type: Number, min: 1980, max: 2100 },
      carburant: { type: String, trim: true, default: '' },
    },
  },
  {
    timestamps: true,
  }
);

camionSchema.index({ etat: 1 });

const Camion = mongoose.model('Camion', camionSchema);

module.exports = Camion;
