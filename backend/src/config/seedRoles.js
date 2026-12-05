const Role = require('../models/Role');
const { ROLES } = require('../constants/roles');

const DEFAULT_ROLES = [
  {
    code: ROLES.CITOYEN,
    nom: 'Citoyen',
    description: 'Utilisateur externe pouvant déposer et suivre ses réclamations.',
    permissions: ['reclamations:create_own', 'reclamations:read_own', 'points:read_public'],
  },
  {
    code: ROLES.AGENT_COLLECTE,
    nom: 'Agent de collecte',
    description: 'Personnel opérationnel chargé des tournées et relevés sur le terrain.',
    permissions: ['tournees:read_assigned', 'tournees:execute', 'releves:create'],
  },
  {
    code: ROLES.SUPERVISEUR,
    nom: 'Superviseur',
    description: 'Responsable opérationnel du service de collecte, des tournées et des réclamations.',
    permissions: [
      'zones:manage',
      'points:manage',
      'bacs:manage',
      'camions:manage',
      'tournees:manage',
      'alertes:manage',
      'reclamations:manage',
      'rapports:read',
    ],
  },
  {
    code: ROLES.ADMINISTRATEUR,
    nom: 'Administrateur',
    description: 'Responsable technique et fonctionnel de la plateforme.',
    permissions: ['*'],
  },
];

const seedRoles = async () => {
  await Promise.all(
    DEFAULT_ROLES.map((roleData) =>
      Role.updateOne(
        { code: roleData.code },
        { $setOnInsert: roleData },
        { upsert: true }
      )
    )
  );
};

module.exports = seedRoles;
