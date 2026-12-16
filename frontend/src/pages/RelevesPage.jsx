import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Cpu, Gauge, Plus } from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getBacs } from '../services/bacService';
import { getZones } from '../services/zoneService';
import {
  createManualReleve,
  getReleves,
  simulateReleves,
} from '../services/releveService';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import LoadingSkeleton from '../components/LoadingSkeleton';

const SOURCE_BADGES = {
  manuel: { label: 'Manuel', cls: 'bg-primary bg-opacity-10 text-primary' },
  simulation: { label: 'Simulation', cls: 'bg-info bg-opacity-10 text-info' },
  collecte: { label: 'Collecte (RG05)', cls: 'bg-success bg-opacity-10 text-success' },
};

const fmtDateTime = (val) =>
  val
    ? new Date(val).toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

export default function RelevesPage() {
  const { user } = useAuth();
  const { showSuccess, showError, showInfo } = useToast();
  const isManager = [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);

  const [releves, setReleves] = useState([]);
  const [bacs, setBacs] = useState([]);
  const [zones, setZones] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [bacFilter, setBacFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [page, setPage] = useState(1);

  const [bacId, setBacId] = useState('');
  const [niveau, setNiveau] = useState('50');
  const [commentaire, setCommentaire] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [simZoneId, setSimZoneId] = useState('');
  const [simulating, setSimulating] = useState(false);

  const loadRefs = useCallback(async () => {
    try {
      const [bRes, zRes] = await Promise.all([
        getBacs({ limit: 100 }),
        getZones({ limit: 100 }),
      ]);
      setBacs(bRes.data?.bacs || []);
      setZones(zRes.data?.zones || []);
    } catch (err) {
      showError(err.message);
    }
  }, [showError]);

  const loadReleves = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getReleves({
        bacId: bacFilter,
        source: sourceFilter,
        page,
        limit: 10,
      });
      setReleves(res.data?.releves || []);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [bacFilter, sourceFilter, page, showError]);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadReleves();
  }, [loadReleves]);

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!bacId) {
      showError('Veuillez sélectionner un bac.');
      return;
    }
    const val = Number(niveau);
    if (Number.isNaN(val) || val < 0 || val > 100) {
      showError('Le niveau doit être compris entre 0 et 100%.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createManualReleve({ bacId, niveau: val, commentaire });
      const alertAction = res.data?.alertAction;
      if (alertAction === 'created' || alertAction === 'escalated') {
        showInfo(
          `Relevé enregistré (${val}%) — Alerte ${res.data?.alerte?.niveau} déclenchée automatiquement !`
        );
      } else {
        showSuccess(`Relevé manuel enregistré (${val}%).`);
      }
      setCommentaire('');
      await Promise.all([loadReleves(), loadRefs()]);
    } catch (err) {
      showError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulate = async () => {
    setSimulating(true);
    try {
      const res = await simulateReleves(simZoneId ? { zoneId: simZoneId } : {});
      const count = res.data?.simulatedCount || 0;
      const alertsCount = res.data?.alertsTriggered?.length || 0;
      showSuccess(
        `Simulation exécutée sur ${count} bac(s)${alertsCount > 0 ? ` — ${alertsCount} alerte(s) déclenchée(s).` : '.'}`
      );
      await Promise.all([loadReleves(), loadRefs()]);
    } catch (err) {
      showError(err.message);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-4">
        <div className="col-lg-4 d-flex flex-column gap-4">
          <div className="eco-card p-4">
            <div className="d-flex align-items-center gap-2 mb-3">
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{ width: 34, height: 34, backgroundColor: '#f0fdf4', color: '#16a34a' }}
              >
                <Plus size={16} />
              </div>
              <h2 className="h6 fw-bold mb-0">Saisir un relevé manuel</h2>
            </div>

            <form onSubmit={handleManualSubmit}>
              <div className="mb-3">
                <label htmlFor="relBac" className="form-label small fw-semibold">
                  Bac concerné *
                </label>
                <select
                  id="relBac"
                  className="form-select"
                  value={bacId}
                  onChange={(e) => setBacId(e.target.value)}
                  required
                >
                  <option value="">Sélectionner un bac...</option>
                  {bacs.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.code} — {b.pointCollecteId?.nom || 'Point'} ({b.niveauRemplissage}%)
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-3">
                <div className="d-flex justify-content-between small mb-1">
                  <label htmlFor="relNiv" className="fw-semibold">
                    Niveau de remplissage *
                  </label>
                  <span className="fw-bold text-success">{niveau}%</span>
                </div>
                <input
                  id="relNiv"
                  type="range"
                  min={0}
                  max={100}
                  className="form-range"
                  value={niveau}
                  onChange={(e) => setNiveau(e.target.value)}
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  className="form-control form-control-sm mt-1"
                  value={niveau}
                  onChange={(e) => setNiveau(e.target.value)}
                  required
                />
              </div>

              <div className="mb-4">
                <label htmlFor="relCom" className="form-label small fw-semibold">
                  Commentaire
                </label>
                <input
                  id="relCom"
                  type="text"
                  className="form-control"
                  placeholder="Observation terrain..."
                  value={commentaire}
                  onChange={(e) => setCommentaire(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-eco w-100" disabled={submitting}>
                {submitting ? 'Enregistrement...' : 'Enregistrer le relevé'}
              </button>
            </form>
          </div>

          {isManager && (
            <div className="eco-card p-4">
              <div className="d-flex align-items-center gap-2 mb-2">
                <Cpu size={18} className="text-info" />
                <h2 className="h6 fw-bold mb-0">Simulation de relevés</h2>
              </div>
              <p className="text-muted small mb-3">
                Simule une hausse réaliste (+8% à +25%) sur les bacs opérationnels et exécute le moteur d’alertes automatique.
              </p>
              <div className="mb-3">
                <select
                  className="form-select form-select-sm"
                  value={simZoneId}
                  onChange={(e) => setSimZoneId(e.target.value)}
                >
                  <option value="">Toutes les zones</option>
                  {zones.map((z) => (
                    <option key={z._id} value={z._id}>
                      {z.code} — {z.nom}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm w-100 d-inline-flex align-items-center justify-content-center gap-2"
                disabled={simulating}
                onClick={handleSimulate}
              >
                <Activity size={15} />
                {simulating ? 'Simulation en cours...' : 'Lancer une simulation'}
              </button>
            </div>
          )}
        </div>

        <div className="col-lg-8">
          <div className="eco-card overflow-hidden">
            <div className="p-3 bg-white border-bottom">
              <div className="row g-2">
                <div className="col-md-6">
                  <select
                    className="form-select form-select-sm"
                    value={bacFilter}
                    onChange={(e) => {
                      setBacFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Tous les bacs</option>
                    {bacs.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.code} — {b.pointCollecteId?.nom || ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6">
                  <select
                    className="form-select form-select-sm"
                    value={sourceFilter}
                    onChange={(e) => {
                      setSourceFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Toutes sources</option>
                    <option value="manuel">Manuel</option>
                    <option value="simulation">Simulation</option>
                    <option value="collecte">Collecte (RG05)</option>
                  </select>
                </div>
              </div>
            </div>

            {loading ? (
              <LoadingSkeleton rows={4} />
            ) : releves.length === 0 ? (
              <EmptyState
                icon={Gauge}
                title="Aucun relevé enregistré"
                description="Saisissez un relevé manuel ou lancez une simulation pour alimenter l'historique."
              />
            ) : (
              <div className="table-responsive">
                <table className="table eco-table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Bac & Point</th>
                      <th>Niveau</th>
                      <th>Source</th>
                      <th>Détails</th>
                    </tr>
                  </thead>
                  <tbody>
                    {releves.map((r) => {
                      const src = SOURCE_BADGES[r.source] || SOURCE_BADGES.manuel;
                      return (
                        <tr key={r._id}>
                          <td className="small text-muted">{fmtDateTime(r.dateReleve)}</td>
                          <td className="small">
                            <div className="fw-bold text-dark">{r.bacId?.code || '—'}</div>
                            <div className="text-muted">{r.pointCollecteId?.nom || '—'}</div>
                          </td>
                          <td style={{ minWidth: 115 }}>
                            <div className="d-flex align-items-center gap-2">
                              <div className="progress flex-grow-1" style={{ height: 6 }}>
                                <div
                                  className={`progress-bar ${
                                    r.niveau >= 90
                                      ? 'bg-danger'
                                      : r.niveau >= 75
                                        ? 'bg-warning'
                                        : 'bg-success'
                                  }`}
                                  style={{ width: `${r.niveau}%` }}
                                />
                              </div>
                              <span className="small fw-bold">{r.niveau}%</span>
                            </div>
                          </td>
                          <td>
                            <span className={`badge rounded-pill px-2 ${src.cls}`}>{src.label}</span>
                          </td>
                          <td className="small text-muted">
                            {r.tourneeId ? (
                              <Link
                                to={`/tournees/${r.tourneeId._id}`}
                                className="text-success text-decoration-none fw-semibold"
                              >
                                {r.tourneeId.code}
                              </Link>
                            ) : (
                              r.commentaire || (r.auteurId ? `${r.auteurId.prenom} ${r.auteurId.nom}` : '—')
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={setPage}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
