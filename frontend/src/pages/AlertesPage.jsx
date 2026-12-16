import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Play,
  Settings,
} from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  getAlertes,
  getAlertParams,
  updateAlerteStatut,
  upsertAlertParam,
} from '../services/alerteService';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import LoadingSkeleton from '../components/LoadingSkeleton';

const NIVEAU_BADGES = {
  info: { label: 'Info', cls: 'bg-info bg-opacity-10 text-info' },
  avertissement: { label: 'Avertissement', cls: 'bg-warning bg-opacity-10 text-warning' },
  critique: { label: 'Critique', cls: 'bg-danger bg-opacity-10 text-danger' },
};

const STATUT_BADGES = {
  ouverte: { label: 'Ouverte', cls: 'bg-danger bg-opacity-10 text-danger' },
  prise_en_charge: { label: 'Prise en charge', cls: 'bg-warning bg-opacity-10 text-warning' },
  cloturee: { label: 'Clôturée', cls: 'bg-success bg-opacity-10 text-success' },
};

const PARAM_TYPES = [
  { value: 'global', label: 'Global (par défaut)' },
  { value: 'ordures_menageres', label: 'Ordures ménagères' },
  { value: 'recyclable', label: 'Recyclable' },
  { value: 'verre', label: 'Verre' },
  { value: 'organique', label: 'Organique' },
];

export default function AlertesPage() {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const isManager = [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);

  const [activeTab, setActiveTab] = useState('alertes');
  const [alertes, setAlertes] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [statutFilter, setStatutFilter] = useState('');
  const [niveauFilter, setNiveauFilter] = useState('');
  const [page, setPage] = useState(1);

  const [params, setParams] = useState([]);
  const [paramForm, setParamForm] = useState({
    typeBac: 'global',
    seuilAvertissement: '75',
    seuilCritique: '90',
    delaiMaxSansCollecteHeures: '48',
    actif: true,
  });
  const [savingParam, setSavingParam] = useState(false);

  const loadAlertes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAlertes({
        statut: statutFilter,
        niveau: niveauFilter,
        page,
        limit: 10,
      });
      setAlertes(res.data?.alertes || []);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statutFilter, niveauFilter, page, showError]);

  const loadParams = useCallback(async () => {
    if (!isManager) return;
    try {
      const res = await getAlertParams();
      setParams(res.data?.parametres || []);
    } catch (err) {
      showError(err.message);
    }
  }, [isManager, showError]);

  useEffect(() => {
    loadAlertes();
  }, [loadAlertes]);

  useEffect(() => {
    loadParams();
  }, [loadParams]);

  const stats = useMemo(
    () => ({
      total: pagination.total || alertes.length,
      ouvertes: alertes.filter((a) => a.statut === 'ouverte').length,
      critiques: alertes.filter((a) => a.niveau === 'critique' && a.statut !== 'cloturee').length,
      cloturees: alertes.filter((a) => a.statut === 'cloturee').length,
    }),
    [alertes, pagination.total]
  );

  const handleUpdateStatut = async (alerte, nextStatut) => {
    try {
      await updateAlerteStatut(alerte._id, {
        statut: nextStatut,
        ...(nextStatut === 'cloturee' ? { commentaireResolution: 'Traitée par le superviseur.' } : {}),
      });
      showSuccess(`Alerte passée au statut "${STATUT_BADGES[nextStatut]?.label}".`);
      await loadAlertes();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleSaveParam = async (e) => {
    e.preventDefault();
    const warn = Number(paramForm.seuilAvertissement);
    const crit = Number(paramForm.seuilCritique);
    if (crit <= warn) {
      showError("Le seuil critique doit être strictement supérieur au seuil d'avertissement.");
      return;
    }

    setSavingParam(true);
    try {
      await upsertAlertParam(paramForm.typeBac, {
        seuilAvertissement: warn,
        seuilCritique: crit,
        delaiMaxSansCollecteHeures: Number(paramForm.delaiMaxSansCollecteHeures || 48),
        actif: paramForm.actif,
      });
      showSuccess(`Seuils enregistrés pour "${paramForm.typeBac}".`);
      await loadParams();
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingParam(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-sm-6 col-xl-3">
          <StatCard title="Total alertes" value={stats.total} icon={BellRing} tone="forest" />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard title="Ouvertes (page)" value={stats.ouvertes} icon={AlertTriangle} tone="warning" />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard title="Critiques actives" value={stats.critiques} icon={AlertOctagon} tone="danger" />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard title="Clôturées (page)" value={stats.cloturees} icon={CheckCircle2} tone="success" />
        </div>
      </div>

      {isManager && (
        <ul className="nav nav-pills gap-2">
          <li className="nav-item">
            <button
              type="button"
              className={`nav-link btn-sm ${activeTab === 'alertes' ? 'active bg-success' : 'text-dark bg-white border'}`}
              onClick={() => setActiveTab('alertes')}
            >
              Alertes opérationnelles
            </button>
          </li>
          <li className="nav-item">
            <button
              type="button"
              className={`nav-link btn-sm d-inline-flex align-items-center gap-1 ${activeTab === 'parametres' ? 'active bg-success' : 'text-dark bg-white border'}`}
              onClick={() => setActiveTab('parametres')}
            >
              <Settings size={14} />
              Paramètres de seuils
            </button>
          </li>
        </ul>
      )}

      {activeTab === 'alertes' ? (
        <div className="eco-card overflow-hidden">
          <div className="p-3 bg-white border-bottom">
            <div className="row g-2">
              <div className="col-md-4">
                <select
                  className="form-select form-select-sm"
                  value={statutFilter}
                  onChange={(e) => {
                    setStatutFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Tous statuts</option>
                  <option value="ouverte">Ouverte</option>
                  <option value="prise_en_charge">Prise en charge</option>
                  <option value="cloturee">Clôturée</option>
                </select>
              </div>
              <div className="col-md-4">
                <select
                  className="form-select form-select-sm"
                  value={niveauFilter}
                  onChange={(e) => {
                    setNiveauFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Tous niveaux</option>
                  <option value="critique">Critique</option>
                  <option value="avertissement">Avertissement</option>
                  <option value="info">Info</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <LoadingSkeleton rows={4} />
          ) : alertes.length === 0 ? (
            <EmptyState
              icon={BellRing}
              title="Aucune alerte détectée"
              description="Le moteur d'alertes génère automatiquement une alerte dès qu'un relevé franchit un seuil configuré."
            />
          ) : (
            <div className="table-responsive">
              <table className="table eco-table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Niveau & Type</th>
                    <th>Message & Ressource</th>
                    <th>Date</th>
                    <th>Statut</th>
                    {isManager && <th className="text-end">Traitement</th>}
                  </tr>
                </thead>
                <tbody>
                  {alertes.map((a) => {
                    const niv = NIVEAU_BADGES[a.niveau] || NIVEAU_BADGES.info;
                    const st = STATUT_BADGES[a.statut] || STATUT_BADGES.ouverte;
                    return (
                      <tr key={a._id}>
                        <td>
                          <span className={`badge rounded-pill px-2 ${niv.cls}`}>{niv.label}</span>
                          <div className="text-muted small mt-1">{a.type}</div>
                        </td>
                        <td className="small">
                          <div className="fw-semibold text-dark">{a.message}</div>
                          <div className="text-muted">
                            {a.bacId ? `Bac ${a.bacId.code}` : ''}
                            {a.pointCollecteId ? ` • ${a.pointCollecteId.nom}` : ''}
                          </div>
                        </td>
                        <td className="small text-muted">
                          {new Date(a.dateDeclenchement).toLocaleString('fr-FR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td>
                          <span className={`badge rounded-pill px-2 ${st.cls}`}>{st.label}</span>
                        </td>
                        {isManager && (
                          <td className="text-end">
                            <div className="btn-group btn-group-sm">
                              {a.statut === 'ouverte' && (
                                <button
                                  type="button"
                                  className="btn btn-outline-warning"
                                  onClick={() => handleUpdateStatut(a, 'prise_en_charge')}
                                  title="Prendre en charge"
                                >
                                  <Play size={13} />
                                </button>
                              )}
                              {a.statut !== 'cloturee' && (
                                <button
                                  type="button"
                                  className="btn btn-outline-success"
                                  onClick={() => handleUpdateStatut(a, 'cloturee')}
                                  title="Clôturer l'alerte"
                                >
                                  <CheckCircle2 size={13} />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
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
      ) : (
        <div className="row g-4">
          <div className="col-lg-5">
            <div className="eco-card p-4">
              <h2 className="h6 fw-bold mb-3">Configurer un seuil d’alerte</h2>
              <form onSubmit={handleSaveParam}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Type de bac</label>
                  <select
                    className="form-select"
                    value={paramForm.typeBac}
                    onChange={(e) => setParamForm((p) => ({ ...p, typeBac: e.target.value }))}
                  >
                    {PARAM_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label small fw-semibold">Avertissement (%)</label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      className="form-control"
                      value={paramForm.seuilAvertissement}
                      onChange={(e) =>
                        setParamForm((p) => ({ ...p, seuilAvertissement: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-semibold">Critique (%)</label>
                    <input
                      type="number"
                      min={2}
                      max={100}
                      className="form-control"
                      value={paramForm.seuilCritique}
                      onChange={(e) =>
                        setParamForm((p) => ({ ...p, seuilCritique: e.target.value }))
                      }
                      required
                    />
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">
                    Délai max sans collecte (heures)
                  </label>
                  <input
                    type="number"
                    min={1}
                    className="form-control"
                    value={paramForm.delaiMaxSansCollecteHeures}
                    onChange={(e) =>
                      setParamForm((p) => ({
                        ...p,
                        delaiMaxSansCollecteHeures: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
                <div className="form-check form-switch mb-4">
                  <input
                    id="paramActif"
                    type="checkbox"
                    className="form-check-input"
                    checked={paramForm.actif}
                    onChange={(e) => setParamForm((p) => ({ ...p, actif: e.target.checked }))}
                  />
                  <label htmlFor="paramActif" className="form-check-label small">
                    Règle active
                  </label>
                </div>
                <button type="submit" className="btn btn-eco w-100" disabled={savingParam}>
                  {savingParam ? 'Enregistrement...' : 'Enregistrer les seuils'}
                </button>
              </form>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="eco-card overflow-hidden">
              <div className="p-3 bg-white border-bottom">
                <h2 className="h6 fw-bold mb-0">Règles de seuils enregistrées</h2>
              </div>
              <div className="table-responsive">
                <table className="table eco-table mb-0">
                  <thead>
                    <tr>
                      <th>Type de bac</th>
                      <th>Avertissement</th>
                      <th>Critique</th>
                      <th>Délai max</th>
                      <th>État</th>
                    </tr>
                  </thead>
                  <tbody>
                    {params.map((p) => (
                      <tr key={p._id}>
                        <td className="fw-bold small">{p.typeBac}</td>
                        <td className="small text-warning fw-semibold">{p.seuilAvertissement}%</td>
                        <td className="small text-danger fw-semibold">{p.seuilCritique}%</td>
                        <td className="small text-muted">{p.delaiMaxSansCollecteHeures} h</td>
                        <td>
                          <span
                            className={`badge rounded-pill ${
                              p.actif
                                ? 'bg-success bg-opacity-10 text-success'
                                : 'bg-secondary bg-opacity-10 text-secondary'
                            }`}
                          >
                            {p.actif ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
