import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BellRing,
  Download,
  Gauge,
  MessageSquareWarning,
  Route as RouteIcon,
  Scale,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { getZones } from '../services/zoneService';
import { downloadToursCsv, getOperationalReport } from '../services/rapportService';
import StatCard from '../components/StatCard';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function RapportsPage() {
  const { showSuccess, showError } = useToast();

  const [report, setReport] = useState(null);
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [zoneId, setZoneId] = useState('');

  const loadZones = useCallback(async () => {
    try {
      const res = await getZones({ limit: 100 });
      setZones(res.data?.zones || []);
    } catch {
      // ignore
    }
  }, []);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getOperationalReport({ dateFrom, dateTo, zoneId });
      setReport(res.data || null);
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, zoneId, showError]);

  useEffect(() => {
    loadZones();
  }, [loadZones]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadToursCsv({ dateFrom, dateTo, zoneId });
      showSuccess('Export CSV des tournées téléchargé.');
    } catch (err) {
      showError(err.message);
    } finally {
      setExporting(false);
    }
  };

  const summary = report?.summary || {};

  return (
    <div className="d-flex flex-column gap-4">
      <div className="eco-card p-3">
        <div className="row g-2 align-items-end">
          <div className="col-sm-3">
            <label className="form-label small fw-semibold mb-1">Date début</label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div className="col-sm-3">
            <label className="form-label small fw-semibold mb-1">Date fin</label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
          <div className="col-sm-3">
            <label className="form-label small fw-semibold mb-1">Zone</label>
            <select
              className="form-select form-select-sm"
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
            >
              <option value="">Toutes les zones</option>
              {zones.map((z) => (
                <option key={z._id} value={z._id}>
                  {z.code} — {z.nom}
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-3 text-sm-end">
            <button
              type="button"
              className="btn btn-eco btn-sm w-100 d-inline-flex align-items-center justify-content-center gap-2"
              disabled={exporting}
              onClick={handleExport}
            >
              <Download size={15} />
              {exporting ? 'Export...' : 'Exporter CSV (Tournées)'}
            </button>
          </div>
        </div>
      </div>

      {loading || !report ? (
        <div className="eco-card p-3">
          <LoadingSkeleton rows={5} />
        </div>
      ) : (
        <>
          <div className="row g-3">
            <div className="col-sm-6 col-xl-3">
              <StatCard
                title="Tournées"
                value={summary.totalTournees ?? 0}
                subtitle={`${summary.completedTournees ?? 0} terminée(s)`}
                icon={RouteIcon}
                tone="forest"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                title="Charge collectée"
                value={`${Number(summary.totalCollectedKg || 0).toLocaleString('fr-FR')} kg`}
                subtitle={`Estimée : ${Number(summary.totalEstimatedKg || 0).toLocaleString('fr-FR')} kg`}
                icon={Scale}
                tone="success"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                title="Remplissage moyen"
                value={`${summary.avgFillGlobal ?? 0}%`}
                subtitle={`Sur ${summary.totalBacs ?? 0} bac(s)`}
                icon={Gauge}
                tone="info"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                title="Alertes / Réclamations"
                value={`${summary.openAlertesCount ?? 0} / ${summary.totalReclamations ?? 0}`}
                subtitle="Alertes ouvertes / Réclamations"
                icon={BellRing}
                tone="warning"
              />
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-6">
              <div className="eco-card p-4 h-100">
                <h2 className="h6 fw-bold mb-3 d-flex align-items-center gap-2">
                  <BarChart3 size={16} className="text-success" />
                  Répartition des bacs par type
                </h2>
                {(report.bacsByType || []).length === 0 ? (
                  <p className="text-muted small mb-0">Aucune donnée de bacs.</p>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {report.bacsByType.map((item) => (
                      <div key={item.type}>
                        <div className="d-flex justify-content-between small mb-1">
                          <span className="fw-semibold text-capitalize">{item.type}</span>
                          <span className="text-muted">
                            {item.count} bac(s) • Moy. {item.avgFill}%
                          </span>
                        </div>
                        <div className="progress" style={{ height: 8 }}>
                          <div
                            className={`progress-bar ${
                              item.avgFill >= 80
                                ? 'bg-danger'
                                : item.avgFill >= 60
                                  ? 'bg-warning'
                                  : 'bg-success'
                            }`}
                            style={{ width: `${item.avgFill}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="col-lg-6">
              <div className="eco-card p-4 h-100">
                <h2 className="h6 fw-bold mb-3 d-flex align-items-center gap-2">
                  <MessageSquareWarning size={16} className="text-success" />
                  Relevés par source & Réclamations
                </h2>
                <div className="row g-3">
                  <div className="col-6">
                    <div className="small fw-semibold text-muted mb-2">Relevés enregistrés</div>
                    {(report.relevesBySource || []).length === 0 ? (
                      <div className="small text-muted">Aucun relevé.</div>
                    ) : (
                      report.relevesBySource.map((r) => (
                        <div
                          key={r.source}
                          className="d-flex justify-content-between small py-1 border-bottom"
                        >
                          <span className="text-capitalize">{r.source}</span>
                          <strong>{r.count}</strong>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="col-6">
                    <div className="small fw-semibold text-muted mb-2">Réclamations</div>
                    {(report.reclamationsByStatut || []).length === 0 ? (
                      <div className="small text-muted">Aucune réclamation.</div>
                    ) : (
                      report.reclamationsByStatut.map((r) => (
                        <div
                          key={r.statut}
                          className="d-flex justify-content-between small py-1 border-bottom"
                        >
                          <span className="text-capitalize">{r.statut}</span>
                          <strong>{r.count}</strong>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="eco-card overflow-hidden">
            <div className="p-3 bg-white border-bottom">
              <h2 className="h6 fw-bold mb-0">Synthèse des tournées ({report.tourneesSummary.length})</h2>
            </div>
            <div className="table-responsive">
              <table className="table eco-table mb-0">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Date</th>
                    <th>Zone</th>
                    <th>Camion</th>
                    <th>Statut</th>
                    <th className="text-end">Collecté / Estimé</th>
                  </tr>
                </thead>
                <tbody>
                  {report.tourneesSummary.map((t) => (
                    <tr key={t.id}>
                      <td className="fw-bold small">{t.code}</td>
                      <td className="small text-muted">
                        {t.datePlanifiee ? new Date(t.datePlanifiee).toLocaleDateString('fr-FR') : '—'}
                      </td>
                      <td className="small">{t.zone}</td>
                      <td className="small text-muted">{t.camion}</td>
                      <td>
                        <span className="badge rounded-pill bg-light text-dark border">{t.statut}</span>
                      </td>
                      <td className="small text-end fw-semibold">
                        {t.chargeCollecteeKg} / {t.chargeEstimeeKg} kg
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
