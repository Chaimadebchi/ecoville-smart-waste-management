const mongoose = require('mongoose');

const zoneSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Le code de la zone est obligatoire'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, 'Le code doit contenir au moins 2 caractères'],
      maxlength: [30, 'Le code ne peut pas dépasser 30 caractères'],
    },
    nom: {
      type: String,
      required: [true, 'Le nom de la zone est obligatoire'],
      trim: true,
      minlength: [2, 'Le nom doit contenir au moins 2 caractères'],
      maxlength: [100, 'Le nom ne peut pas dépasser 100 caractères'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    perimetre: {
      type: {
        type: String,
        enum: ['Polygon'],
      },
      coordinates: {
        type: [[[Number]]],
      },
    },
    actif: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

zoneSchema.index({ actif: 1 });

const Zone = mongoose.model('Zone', zoneSchema);

module.exports = Zone;
