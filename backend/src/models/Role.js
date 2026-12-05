const mongoose = require('mongoose');
const { ROLE_LIST } = require('../constants/roles');

const roleSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Le code du rôle est obligatoire'],
      unique: true,
      uppercase: true,
      trim: true,
      enum: {
        values: ROLE_LIST,
        message: 'Code de rôle invalide : {VALUE}',
      },
    },
    nom: {
      type: String,
      required: [true, 'Le nom du rôle est obligatoire'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    permissions: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Role = mongoose.model('Role', roleSchema);

module.exports = Role;
