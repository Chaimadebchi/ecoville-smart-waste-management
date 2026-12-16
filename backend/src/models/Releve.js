const mongoose = require('mongoose');

const RELEVE_SOURCES = ['manuel', 'simulation', 'collecte'];

const releveSchema = new mongoose.Schema(
  {
    bacId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bac',
      required: [true, 'Le bac concerné est obligatoire'],
    },
    pointCollecteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PointCollecte',
      required: [true, 'Le point de collecte est obligatoire'],
    },
    niveau: {
      type: Number,
      required: [true, 'Le niveau de remplissage est obligatoire'],
      min: [0, 'Le niveau doit être >= 0'],
      max: [100, 'Le niveau doit être <= 100'],
    },
    source: {
      type: String,
      required: [true, 'La source du relevé est obligatoire'],
      enum: {
        values: RELEVE_SOURCES,
        message: 'Source de relevé invalide : {VALUE}',
      },
      default: 'manuel',
    },
    auteurId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    tourneeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tournee',
    },
    commentaire: {
      type: String,
      trim: true,
      default: '',
    },
    dateReleve: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

releveSchema.index({ bacId: 1, dateReleve: -1 });
releveSchema.index({ pointCollecteId: 1, dateReleve: -1 });
releveSchema.index({ dateReleve: -1 });

const Releve = mongoose.model('Releve', releveSchema);

module.exports = Releve;
