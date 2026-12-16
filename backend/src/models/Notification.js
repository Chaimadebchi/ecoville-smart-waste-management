const mongoose = require('mongoose');

const NOTIFICATION_TYPES = ['alerte', 'tournee', 'reclamation', 'maintenance', 'systeme'];

const notificationSchema = new mongoose.Schema(
  {
    destinataireId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Le destinataire est obligatoire'],
    },
    type: {
      type: String,
      required: true,
      enum: {
        values: NOTIFICATION_TYPES,
        message: 'Type de notification invalide : {VALUE}',
      },
      default: 'systeme',
    },
    titre: {
      type: String,
      required: [true, 'Le titre de la notification est obligatoire'],
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Le message de la notification est obligatoire'],
      trim: true,
    },
    lue: {
      type: Boolean,
      default: false,
    },
    lienRessource: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ destinataireId: 1, lue: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
