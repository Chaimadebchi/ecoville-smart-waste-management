const asyncHandler = require('../utils/asyncHandler');
const rapportService = require('../services/rapport.service');

const getOperationalReport = asyncHandler(async (req, res) => {
  const report = await rapportService.getOperationalReport(req.query);
  res.status(200).json({
    success: true,
    data: report,
  });
});

const exportToursCsv = asyncHandler(async (req, res) => {
  const csv = await rapportService.exportToursCsv(req.query);
  const filename = `ecoville-rapport-tournees-${new Date().toISOString().slice(0, 10)}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.status(200).send(csv);
});

module.exports = {
  getOperationalReport,
  exportToursCsv,
};
