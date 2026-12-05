const mongoose = require('mongoose');

const POINT_STATUSES = ['actif', 'inactif', 'maintenance'];

const pointCollecteSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Le code du point de collecte est obligatoire'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, 'Le code doit contenir au moins 2 caractères'],
      maxlength: [30, 'Le code ne peut pas dépasser 30 caractères'],
    },
    nom: {
      type: String,
      required: [true, 'Le nom du point de collecte est obligatoire'],
      trim: true,
      minlength: [2, 'Le nom doit contenir au moins 2 caractères'],
      maxlength: [120, 'Le nom ne peut pas dépasser 120 caractères'],
    },
    adresse: {
      type: String,
      required: [true, "L'adresse du point de collecte est obligatoire"],
      trim: true,
    },
    zoneId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Zone',
      required: [true, 'La zone de rattachement est obligatoire'],
    },
    localisation: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: [true, 'Les coordonnées GPS [longitude, latitude] sont obligatoires'],
        validate: {
          validator: (coords) => {
            if (!Array.isArray(coords) || coords.length !== 2) return false;
            const [lng, lat] = coords;
            return (
              typeof lng === 'number' &&
              typeof lat === 'number' &&
              !Number.isNaN(lng) &&
              !Number.isNaN(lat) &&
              lng >= -180 &&
              lng <= 180 &&
              lat >= -90 &&
              lat <= 90
            );
          },
          message: 'Coordonnées GeoJSON invalides : [longitude (-180..180), latitude (-90..90)]',
        },
      },
    },
    statut: {
      type: String,
      enum: {
        values: POINT_STATUSES,
        message: 'Statut de point de collecte invalide : {VALUE}',
      },
      default: 'actif',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

pointCollecteSchema.index({ localisation: '2dsphere' });
pointCollecteSchema.index({ zoneId: 1, statut: 1 });

const PointCollecte = mongoose.model('PointCollecte', pointCollecteSchema);

module.exports = PointCollecte;
