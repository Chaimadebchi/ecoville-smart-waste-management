const ParametreAlerte = require('../models/ParametreAlerte');

const DEFAULT_PARAMS = [
  {
    typeBac: 'global',
    seuilAvertissement: 75,
    seuilCritique: 90,
    delaiMaxSansCollecteHeures: 48,
    actif: true,
  },
];

const seedAlertParams = async () => {
  for (const param of DEFAULT_PARAMS) {
    await ParametreAlerte.updateOne(
      { typeBac: param.typeBac },
      { $setOnInsert: param },
      { upsert: true }
    );
  }
};

module.exports = seedAlertParams;
