const Tournee = require('../models/Tournee');
const Bac = require('../models/Bac');
const Releve = require('../models/Releve');
const Alerte = require('../models/Alerte');
const Reclamation = require('../models/Reclamation');
const { assertValidObjectId } = require('../utils/validation');

const buildDateRange = (dateFrom, dateTo) => {
  const range = {};
  if (dateFrom) {
    const from = new Date(dateFrom);
    if (!Number.isNaN(from.getTime())) range.$gte = from;
  }
  if (dateTo) {
    const to = new Date(dateTo);
    if (!Number.isNaN(to.getTime())) {
      to.setHours(23, 59, 59, 999);
      range.$lte = to;
    }
  }
  return Object.keys(range).length > 0 ? range : null;
};

const getOperationalReport = async (query = {}) => {
  const dateRange = buildDateRange(query.dateFrom, query.dateTo);
  const tourFilter = {};
  if (dateRange) tourFilter.datePlanifiee = dateRange;
  if (query.zoneId) {
    assertValidObjectId(query.zoneId, 'Identifiant zone');
    tourFilter.zoneId = query.zoneId;
  }

  const releveFilter = {};
  if (dateRange) releveFilter.dateReleve = dateRange;

  const [
    tournees,
    bacsByType,
    relevesBySource,
    reclamationsByStatut,
    openAlertesCount,
    totalAlertesCount,
  ] = await Promise.all([
    Tournee.find(tourFilter)
      .populate('zoneId', 'code nom')
      .populate('camionId', 'immatriculation capaciteKg')
      .sort({ datePlanifiee: -1 })
      .lean(),
    Bac.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          avgFill: { $avg: '$niveauRemplissage' },
          totalCapacityLitres: { $sum: '$capaciteLitres' },
        },
      },
      { $sort: { count: -1 } },
    ]),
    Releve.aggregate([
      ...(Object.keys(releveFilter).length ? [{ $match: releveFilter }] : []),
      {
        $group: {
          _id: '$source',
          count: { $sum: 1 },
          avgNiveau: { $avg: '$niveau' },
        },
      },
      { $sort: { count: -1 } },
    ]),
    Reclamation.aggregate([
      {
        $group: {
          _id: '$statut',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]),
    Alerte.countDocuments({ statut: { $in: ['ouverte', 'prise_en_charge'] } }),
    Alerte.countDocuments({}),
  ]);

  const tonnageByZoneMap = {};
  let totalCollectedKg = 0;
  let totalEstimatedKg = 0;
  let completedTours = 0;

  tournees.forEach((t) => {
    totalCollectedKg += Number(t.chargeCollecteeKg || 0);
    totalEstimatedKg += Number(t.chargeEstimeeKg || 0);
    if (t.statut === 'terminee') completedTours += 1;

    const zCode = t.zoneId?.code || 'N/A';
    const zNom = t.zoneId?.nom || 'Non assignée';
    if (!tonnageByZoneMap[zCode]) {
      tonnageByZoneMap[zCode] = {
        zoneCode: zCode,
        zoneNom: zNom,
        tourneesCount: 0,
        chargeEstimeeKg: 0,
        chargeCollecteeKg: 0,
      };
    }
    tonnageByZoneMap[zCode].tourneesCount += 1;
    tonnageByZoneMap[zCode].chargeEstimeeKg += Number(t.chargeEstimeeKg || 0);
    tonnageByZoneMap[zCode].chargeCollecteeKg += Number(t.chargeCollecteeKg || 0);
  });

  const totalBacs = bacsByType.reduce((sum, item) => sum + item.count, 0);
  const avgFillGlobal =
    totalBacs > 0
      ? Math.round(
          bacsByType.reduce((sum, item) => sum + item.avgFill * item.count, 0) / totalBacs
        )
      : 0;

  return {
    summary: {
      totalTournees: tournees.length,
      completedTournees: completedTours,
      totalEstimatedKg,
      totalCollectedKg,
      totalBacs,
      avgFillGlobal,
      openAlertesCount,
      totalAlertesCount,
      totalReclamations: reclamationsByStatut.reduce((s, r) => s + r.count, 0),
    },
    tonnageByZone: Object.values(tonnageByZoneMap),
    bacsByType: bacsByType.map((b) => ({
      type: b._id,
      count: b.count,
      avgFill: Math.round(b.avgFill || 0),
      totalCapacityLitres: b.totalCapacityLitres,
    })),
    relevesBySource: relevesBySource.map((r) => ({
      source: r._id,
      count: r.count,
      avgNiveau: Math.round(r.avgNiveau || 0),
    })),
    reclamationsByStatut: reclamationsByStatut.map((r) => ({
      statut: r._id,
      count: r.count,
    })),
    tourneesSummary: tournees.map((t) => ({
      id: t._id,
      code: t.code,
      datePlanifiee: t.datePlanifiee,
      periode: t.periode,
      zone: t.zoneId ? `${t.zoneId.code} — ${t.zoneId.nom}` : '—',
      camion: t.camionId?.immatriculation || '—',
      statut: t.statut,
      chargeEstimeeKg: t.chargeEstimeeKg || 0,
      chargeCollecteeKg: t.chargeCollecteeKg || 0,
      etapesCount: (t.etapes || []).length,
    })),
  };
};

const escapeCsv = (val) => {
  const str = String(val ?? '');
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const exportToursCsv = async (query = {}) => {
  const report = await getOperationalReport(query);
  const headers = [
    'Code Tournee',
    'Date Planifiee',
    'Periode',
    'Zone',
    'Camion',
    'Statut',
    'Etapes',
    'Charge Estimee (kg)',
    'Charge Collectee (kg)',
  ];

  const rows = report.tourneesSummary.map((t) => [
    t.code,
    t.datePlanifiee ? new Date(t.datePlanifiee).toISOString().slice(0, 10) : '',
    t.periode,
    t.zone,
    t.camion,
    t.statut,
    t.etapesCount,
    t.chargeEstimeeKg,
    t.chargeCollecteeKg,
  ]);

  const lines = [headers, ...rows].map((row) => row.map(escapeCsv).join(';'));
  return '\uFEFF' + lines.join('\r\n');
};

module.exports = {
  getOperationalReport,
  exportToursCsv,
};
