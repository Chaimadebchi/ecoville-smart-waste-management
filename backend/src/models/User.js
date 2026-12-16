const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { USER_STATUSES, USER_STATUS_LIST } = require('../constants/roles');

const BCRYPT_SALT_ROUNDS = 12;

const sanitizeUserDocument = (_doc, ret) => {
  delete ret.motDePasse;
  delete ret.__v;
  return ret;
};

const userSchema = new mongoose.Schema(
  {
    nom: {
      type: String,
      required: [true, 'Le nom est obligatoire'],
      trim: true,
      minlength: [2, 'Le nom doit contenir au moins 2 caractères'],
      maxlength: [80, 'Le nom ne peut pas dépasser 80 caractères'],
    },
    prenom: {
      type: String,
      required: [true, 'Le prénom est obligatoire'],
      trim: true,
      minlength: [2, 'Le prénom doit contenir au moins 2 caractères'],
      maxlength: [80, 'Le prénom ne peut pas dépasser 80 caractères'],
    },
    email: {
      type: String,
      required: [true, "L'adresse email est obligatoire"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Format email invalide'],
    },
    motDePasse: {
      type: String,
      required: [true, 'Le mot de passe est obligatoire'],
      minlength: [8, 'Le mot de passe doit contenir au moins 8 caractères'],
      select: false,
    },
    telephone: {
      type: String,
      trim: true,
      default: '',
    },
    adresse: {
      type: String,
      trim: true,
      default: '',
    },
    // Source de vérité unique pour le rôle (référence vers la collection Role)
    roleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Role',
      required: [true, 'Le rôle est obligatoire'],
    },
    statut: {
      type: String,
      enum: {
        values: USER_STATUS_LIST,
        message: 'Statut utilisateur invalide : {VALUE}',
      },
      default: USER_STATUSES.ACTIF,
    },
    profilAgent: {
      matricule: {
        type: String,
        trim: true,
      },
      disponible: {
        type: Boolean,
        default: true,
      },
    },
    avatar: {
      filename: { type: String, trim: true, default: '' },
      originalName: { type: String, trim: true, default: '' },
      mimeType: { type: String, default: '' },
      size: { type: Number, default: 0 },
      updatedAt: { type: Date },
    },
    passwordChangedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeUserDocument },
    toObject: { transform: sanitizeUserDocument },
  }
);

userSchema.index({ roleId: 1, statut: 1 });

userSchema.pre('save', async function hashPasswordIfModified() {
  if (!this.isModified('motDePasse')) {
    return;
  }
  this.motDePasse = await bcrypt.hash(this.motDePasse, BCRYPT_SALT_ROUNDS);
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.motDePasse);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
