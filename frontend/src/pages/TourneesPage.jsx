import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Edit3,
  Eye,
  List,
  Play,
  Plus,
  Route as RouteIcon,
  XCircle,
} from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getZones } from '../services/zoneService';
import { getPointsCollecte } from '../services/pointCollecteService';
import { getCamions } from '../services/camionService';
import { getUsers } from '../services/userService';
import { getTournees, updateTournee } from '../services/tourneeService';
import TourneesCalendarView from '../components/TourneesCalendarView';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';

const STATUT_OPTIONS = [
  { value: 'planifiee', label: 'Planifiée', cls: 'bg-info bg-opacity-10 text-info' },
  { value: 'en_cours', label: 'En cours', cls: 'bg-warning bg-opacity-10 text-warning' },
  { value: 'terminee', label: 'Terminée', cls: 'bg-success bg-opacity-10 text-success' },
  { value: 'annulee', label: 'Annulée', cls: 'bg-secondary bg-opacity-10 text-secondary' },
];

const PERIODE_LABELS = {
  matin: 'Matin',
  apres_midi: 'Après-midi',
  nuit: 'Nuit',
};

const STATUT_MAP = Object.fromEntries(STATUT_OPTIONS.map((s) => [s.value, s]));

const formatDateTimeRange = (debut, fin) => {
  if (!debut || !fin) return '—';
  const d1 = new Date(debut);
  const d2 = new Date(fin);
  const dateStr = d1.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const h1 = d1.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const h2 = d2.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `${dateStr} • ${h1}–${h2}`;
};

export default function TourneesPage({ agentMode = false }) {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const isAgent = user?.role === ROLES.AGENT_COLLECTE || agentMode;
  const canManage = !isAgent && [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);

  const [tournees, setTournees] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [zones, setZones] = useState([]);
  const [points, setPoints] = useState([]);
  const [camions, setCamions] = useState([]);
  const [agents, setAgents] = useState([]);
  const [allTourneesForCal, setAllTourneesForCal] = useState([]);
  const [viewMode, setViewMode] = useState(canManage ? 'calendar' : 'list');

  const [dateFilter, setDateFilter] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [camionFilter, setCamionFilter] = useState('');
  const [agentFilter, setAgentFilter] = useState('');
  const [statutFilter, setStatutFilter] = useState('');
  const [page, setPage] = useState(1);

  const [tourneeToCancel, setTourneeToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadRefs = useCallback(async () => {
    try {
      const requests = [
        getZones({ limit: 100 }),
        getCamions({ limit: 100 }),
        getPointsCollecte({ limit: 100 }),
      ];
      if (canManage) {
        requests.push(getUsers({ role: ROLES.AGENT_COLLECTE, statut: 'ACTIF', limit: 100 }));
        requests.push(getTournees({ limit: 100 }));
      }
      const [zRes, cRes, pRes, aRes, calRes] = await Promise.all(requests);
      setZones(zRes.data?.zones || []);
      setCamions(cRes.data?.camions || []);
      setPoints(pRes.data?.points || []);
      if (aRes) setAgents(aRes.data?.users || []);
      if (calRes) setAllTourneesForCal(calRes.data?.tournees || []);
    } catch {
      // handled in main loader
    }
  }, [canManage]);

  const loadTournees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getTournees({
        date: dateFilter,
        zoneId: zoneFilter,
        camionId: camionFilter,
        agentId: canManage ? agentFilter : '',
        statut: statutFilter,
        page,
        limit: 10,
      });
      setTournees(res.data?.tournees || []);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [dateFilter, zoneFilter, camionFilter, agentFilter, statutFilter, page, canManage, showError]);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadTournees();
  }, [loadTournees]);

  const stats = useMemo(() => {
    return {
      total: pagination.total || tournees.length,
      planifiees: tournees.filter((t) => t.statut === 'planifiee').length,
      enCours: tournees.filter((t) => t.statut === 'en_cours').length,
      terminees: tournees.filter((t) => t.statut === 'terminee').length,
    };
  }, [tournees, pagination.total]);

  const handleConfirmCancel = async () => {
    if (!tourneeToCancel) return;
    setCancelling(true);
    try {
      await updateTournee(tourneeToCancel._id, { statut: 'annulee' });
      showSuccess(`Tournée ${tourneeToCancel.code} annulée.`);
      setTourneeToCancel(null);
      await loadTournees();
    } catch (err) {
      showError(err.message);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h2 className="h5 fw-bold mb-1">
            {isAgent ? 'Mes tournées affectées' : 'Planification & suivi des tournées'}
          </h2>
          <p className="text-muted small mb-0">
            {isAgent
              ? 'Consultez vos tournées assignées, démarrez la collecte et validez chaque étape.'
              : 'Planifiez les tournées, affectez les camions/agents (RG01–RG03) et suivez leur exécution.'}
          </p>
        </div>
        {canManage && (
          <div className="d-flex align-items-center gap-2">
            <div className="btn-group btn-group-sm">
              <button
                type="button"
                className={`btn d-inline-flex align-items-center gap-1 ${
                  viewMode === 'calendar' ? 'btn-eco' : 'btn-outline-secondary'
                }`}
                onClick={() => setViewMode('calendar')}
              >
                <CalendarDays size={15} />
                Calendrier
              </button>
              <button
                type="button"
                className={`btn d-inline-flex align-items-center gap-1 ${
                  viewMode === 'list' ? 'btn-eco' : 'btn-outline-secondary'
                }`}
                onClick={() => setViewMode('list')}
              >
                <List size={15} />
                Liste
              </button>
            </div>
            <Link to="/tournees/nouvelle" className="btn btn-outline-success btn-sm d-inline-flex align-items-center gap-1">
              <Plus size={15} />
              Formulaire avancé
            </Link>
          </div>
        )}
      </div>

      {canManage && viewMode === 'calendar' ? (
        <TourneesCalendarView
          tournees={allTourneesForCal}
          zones={zones}
          points={points}
          camions={camions}
          agents={agents}
          onCreated={async () => {
            await Promise.all([loadRefs(), loadTournees()]);
          }}
        />
      ) : (
        <>

      <div className="row g-3">
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title={isAgent ? 'Mes tournées' : 'Total tournées'}
            value={stats.total}
            subtitle="Selon les filtres actifs"
            icon={RouteIcon}
            tone="forest"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Planifiées (page)"
            value={stats.planifiees}
            subtitle="Prêtes au démarrage"
            icon={CalendarDays}
            tone="info"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="En cours (page)"
            value={stats.enCours}
            subtitle="Collecte active sur le terrain"
            icon={Play}
            tone="warning"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Terminées (page)"
            value={stats.terminees}
            subtitle="Verrouillées (RG04)"
            icon={CheckCircle2}
            tone="success"
          />
        </div>
      </div>

      <div className="eco-card overflow-hidden">
        <div className="p-3 bg-white border-bottom">
          <div className="row g-2 align-items-center">
            <div className="col-6 col-md-2">
              <input
                type="date"
                className="form-control form-control-sm"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filtrer par date"
              />
            </div>
            <div className="col-6 col-md-2">
              <select
                className="form-select form-select-sm"
                value={zoneFilter}
                onChange={(e) => {
                  setZoneFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Toutes zones</option>
                {zones.map((z) => (
                  <option key={z._id} value={z._id}>
                    {z.code} — {z.nom}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-2">
              <select
                className="form-select form-select-sm"
                value={camionFilter}
                onChange={(e) => {
                  setCamionFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Tous camions</option>
                {camions.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.immatriculation}
                  </option>
                ))}
              </select>
            </div>
            {canManage && (
              <div className="col-6 col-md-3">
                <select
                  className="form-select form-select-sm"
                  value={agentFilter}
                  onChange={(e) => {
                    setAgentFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Tous agents</option>
                  {agents.map((a) => (
                    <option key={a.id || a._id} value={a.id || a._id}>
                      {a.prenom} {a.nom}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className={canManage ? 'col-md-3' : 'col-md-6'}>
              <select
                className="form-select form-select-sm"
                value={statutFilter}
                onChange={(e) => {
                  setStatutFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Tous statuts</option>
                {STATUT_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success spinner-border-sm me-2" />
            <span className="text-muted small">Chargement des tournées...</span>
          </div>
        ) : tournees.length === 0 ? (
          <EmptyState
            icon={RouteIcon}
            title={isAgent ? 'Aucune tournée affectée' : 'Aucune tournée trouvée'}
            description={
              isAgent
                ? "Vous n'avez aucune tournée assignée pour ces critères."
                : 'Planifiez une première tournée ou modifiez vos filtres.'
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="table eco-table table-hover mb-0">
              <thead>
                <tr>
                  <th>Tournée & Créneau</th>
                  <th>Zone & Étapes</th>
                  <th>Ressources</th>
                  <th>Charge / Capacité</th>
                  <th>Statut</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tournees.map((t) => {
                  const badge = STATUT_MAP[t.statut] || STATUT_MAP.planifiee;
                  const doneCount = (t.etapes || []).filter((e) => e.statut !== 'en_attente').length;
                  const cap = t.camionId?.capaciteKg || 0;
                  const chargeRef = t.chargeCollecteeKg > 0 ? t.chargeCollecteeKg : t.chargeEstimeeKg;
                  const pct = cap > 0 ? Math.round((chargeRef / cap) * 100) : 0;

                  return (
                    <tr key={t._id}>
                      <td>
                        <div className="fw-bold text-dark d-flex align-items-center gap-2">
                          <span>{t.code}</span>
                          <span className="badge bg-light text-dark border">
                            {PERIODE_LABELS[t.periode] || t.periode}
                          </span>
                        </div>
                        <div className="text-muted small">
                          {formatDateTimeRange(t.heureDebutPrevue, t.heureFinPrevue)}
                        </div>
                      </td>
                      <td className="small">
                        <div className="fw-medium">
                          {t.zoneId ? `${t.zoneId.code} — ${t.zoneId.nom}` : '—'}
                        </div>
                        <div className="text-muted">
                          {doneCount}/{(t.etapes || []).length} étape(s) traitée(s)
                        </div>
                      </td>
                      <td className="small">
                        <div className="fw-medium">{t.camionId?.immatriculation || '—'}</div>
                        <div className="text-muted">
                          {(t.agentIds || []).map((a) => `${a.prenom} ${a.nom}`).join(', ') || '—'}
                        </div>
                      </td>
                      <td className="small">
                        <div className="d-flex align-items-center gap-1">
                          <span>
                            {t.chargeEstimeeKg} kg est. / {t.chargeCollecteeKg} kg coll.
                          </span>
                          {t.alerteDepassementCapacite && (
                            <AlertTriangle size={14} className="text-danger" title="Dépassement capacité (RG03)" />
                          )}
                        </div>
                        {cap > 0 && (
                          <div className="text-muted">
                            Capacité : {cap} kg ({pct}%)
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`badge rounded-pill px-3 ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="text-end">
                        <div className="btn-group btn-group-sm">
                          <Link
                            to={`/tournees/${t._id}`}
                            className="btn btn-outline-success d-inline-flex align-items-center gap-1"
                            title="Ouvrir et exécuter"
                          >
                            <Eye size={14} />
                          </Link>
                          {canManage && t.statut === 'planifiee' && (
                            <>
                              <Link
                                to={`/tournees/${t._id}/modifier`}
                                className="btn btn-outline-primary d-inline-flex align-items-center"
                                title="Modifier la tournée"
                              >
                                <Edit3 size={14} />
                              </Link>
                              <button
                                type="button"
                                className="btn btn-outline-danger d-inline-flex align-items-center"
                                onClick={() => setTourneeToCancel(t)}
                                title="Annuler la tournée"
                              >
                                <XCircle size={14} />
                              </button>
                            </>
                          )}
                        </div>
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
        </>
      )}

      <ConfirmModal
        open={Boolean(tourneeToCancel)}
        title="Annuler la tournée"
        message={
          tourneeToCancel
            ? `Voulez-vous vraiment annuler la tournée planifiée ${tourneeToCancel.code} ?`
            : ''
        }
        confirmLabel="Annuler la tournée"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setTourneeToCancel(null)}
      />
    </div>
  );
}
