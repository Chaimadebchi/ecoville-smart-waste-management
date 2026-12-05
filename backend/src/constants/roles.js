const ROLES = Object.freeze({
  CITOYEN: 'CITOYEN',
  AGENT_COLLECTE: 'AGENT_COLLECTE',
  SUPERVISEUR: 'SUPERVISEUR',
  ADMINISTRATEUR: 'ADMINISTRATEUR',
});

const ROLE_LIST = Object.freeze(Object.values(ROLES));

const USER_STATUSES = Object.freeze({
  ACTIF: 'ACTIF',
  INACTIF: 'INACTIF',
  SUSPENDU: 'SUSPENDU',
});

const USER_STATUS_LIST = Object.freeze(Object.values(USER_STATUSES));

module.exports = {
  ROLES,
  ROLE_LIST,
  USER_STATUSES,
  USER_STATUS_LIST,
};
