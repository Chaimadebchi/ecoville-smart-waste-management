const mongoose = require('mongoose');

const MAINTENANCE_TYPES = ['preventive', 'corrective', 'controle_technique'];
const MAINTENANCE_STATUTS = ['planifiee', 'en_cours', 'terminee', 'annulee'];

const maintenanceSchema = new mongoose.Schema(
  {
    camionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Camion',
      required: [true, 'Le camion concerné est obligatoire'],
    },
    type: {
      type: String,
      required: [true, 'Le type de maintenance est obligatoire'],
      enum: {
        values: MAINTENANCE_TYPES,
        message: 'Type de maintenance invalide : {VALUE}',
      },
    },
    dateDebut: {
      type: Date,
      required: [true, 'La date de début est obligatoire'],
    },
    dateFinPrevue: {
      type: Date,
    },
    dateFinReelle: {
      type: Date,
    },
    description: {
      type: String,
      required: [true, 'La description est obligatoire'],
      trim: true,
    },
    cout: {
      type: Number,
      min: [0, 'Le coût doit être >= 0'],
      default: 0,
    },
    statut: {
      type: String,
      enum: {
        values: MAINTENANCE_STATUTS,
        message: 'Statut de maintenance invalide : {VALUE}',
      },
      default: 'planifiee',
    },
    creePar: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, "L'auteur de la création est obligatoire"],
    },
  },
  {
    timestamps: true,
  }
);

maintenanceSchema.index({ camionId: 1, statut: 1, dateDebut: -1 });

const Maintenance = mongoose.model('Maintenance', maintenanceSchema);

module.exports = Maintenance;
