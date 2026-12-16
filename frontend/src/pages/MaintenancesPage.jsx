import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  Play,
  Plus,
  Trash2,
  Wrench,
  XCircle,
} from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getCamions } from '../services/camionService';
import {
  createMaintenance,
  deleteMaintenance,
  getMaintenances,
  updateMaintenance,
} from '../services/maintenanceService';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';

const INITIAL_FORM = {
  camionId: '',
  type: 'preventive',
  dateDebut: '',
  dateFinPrevue: '',
  cout: '0',
  statut: 'planifiee',
  description: '',
};

const TYPE_OPTIONS = [
  { value: 'preventive', label: 'Préventive' },
  { value: 'corrective', label: 'Corrective' },
  { value: 'controle_technique', label: 'Contrôle technique' },
];

const STATUT_OPTIONS = [
  { value: 'planifiee', label: 'Planifiée', cls: 'bg-info bg-opacity-10 text-info' },
  { value: 'en_cours', label: 'En cours', cls: 'bg-warning bg-opacity-10 text-warning' },
  { value: 'terminee', label: 'Terminée', cls: 'bg-success bg-opacity-10 text-success' },
  { value: 'annulee', label: 'Annulée', cls: 'bg-secondary bg-opacity-10 text-secondary' },
];

const TYPE_MAP = Object.fromEntries(TYPE_OPTIONS.map((t) => [t.value, t.label]));
const STATUT_MAP = Object.fromEntries(STATUT_OPTIONS.map((s) => [s.value, s]));

const toInputDate = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

export default function MaintenancesPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const canManage = [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);

  const [maintenances, setMaintenances] = useState([]);
  const [allMaintStats, setAllMaintStats] = useState([]);
  const [camions, setCamions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [camionFilter, setCamionFilter] = useState(searchParams.get('camionId') || '');
  const [typeFilter, setTypeFilter] = useState('');
  const [statutFilter, setStatutFilter] = useState('');
  const [page, setPage] = useState(1);

  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM,
    camionId: searchParams.get('camionId') || '',
  }));
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCamions = useCallback(async () => {
    try {
      const res = await getCamions({ limit: 100 });
      setCamions(res.data?.camions || []);
    } catch (err) {
      showError(err.message);
    }
  }, [showError]);

  const loadStats = useCallback(async () => {
    try {
      const res = await getMaintenances({ limit: 100 });
      setAllMaintStats(res.data?.maintenances || []);
    } catch {
      // handled below
    }
  }, []);

  const loadMaintenances = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getMaintenances({
        camionId: camionFilter,
        type: typeFilter,
        statut: statutFilter,
        page,
        limit: 10,
      });
      setMaintenances(res.data?.maintenances || []);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [camionFilter, typeFilter, statutFilter, page, showError]);

  useEffect(() => {
    loadCamions();
    loadStats();
  }, [loadCamions, loadStats]);

  useEffect(() => {
    loadMaintenances();
  }, [loadMaintenances]);

  const stats = useMemo(() => {
    return {
      total: allMaintStats.length,
      planifiees: allMaintStats.filter((m) => m.statut === 'planifiee').length,
      enCours: allMaintStats.filter((m) => m.statut === 'en_cours').length,
      terminees: allMaintStats.filter((m) => m.statut === 'terminee').length,
    };
  }, [allMaintStats]);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.camionId) {
      showError('Veuillez sélectionner un camion.');
      return;
    }
    if (!form.dateDebut) {
      showError('La date de début est obligatoire.');
      return;
    }
    if (form.dateFinPrevue && new Date(form.dateFinPrevue) < new Date(form.dateDebut)) {
      showError('La date de fin prévue doit être postérieure ou égale à la date de début.');
      return;
    }

    setSubmitting(true);
    const payload = {
      camionId: form.camionId,
      type: form.type,
      dateDebut: form.dateDebut,
      ...(form.dateFinPrevue ? { dateFinPrevue: form.dateFinPrevue } : {}),
      cout: Number(form.cout || 0),
      statut: form.statut,
      description: form.description.trim(),
    };

    try {
      if (editingId) {
        await updateMaintenance(editingId, payload);
        showSuccess('Maintenance mise à jour (état du camion synchronisé).');
      } else {
        await createMaintenance(payload);
        showSuccess('Maintenance enregistrée avec succès.');
      }
      resetForm();
      await Promise.all([loadMaintenances(), loadStats(), loadCamions()]);
    } catch (err) {
      showError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (m) => {
    setEditingId(m._id);
    setForm({
      camionId: m.camionId?._id || m.camionId || '',
      type: m.type || 'preventive',
      dateDebut: toInputDate(m.dateDebut),
      dateFinPrevue: toInputDate(m.dateFinPrevue),
      cout: String(m.cout ?? 0),
      statut: m.statut || 'planifiee',
      description: m.description || '',
    });
  };

  const handleQuickStatus = async (m, nextStatut) => {
    try {
      await updateMaintenance(m._id, { statut: nextStatut });
      showSuccess(`Maintenance passée en "${STATUT_MAP[nextStatut]?.label}".`);
      await Promise.all([loadMaintenances(), loadStats(), loadCamions()]);
    } catch (err) {
      showError(err.message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteMaintenance(toDelete._id);
      showSuccess('Opération de maintenance supprimée.');
      if (editingId === toDelete._id) resetForm();
      setToDelete(null);
      await Promise.all([loadMaintenances(), loadStats(), loadCamions()]);
    } catch (err) {
      showError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Total maintenances"
            value={stats.total}
            subtitle="Historique flotte"
            icon={Wrench}
            tone="forest"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Planifiées"
            value={stats.planifiees}
            subtitle="À venir"
            icon={CalendarClock}
            tone="info"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="En cours"
            value={stats.enCours}
            subtitle="Camions immobilisés"
            icon={Wrench}
            tone="warning"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Terminées"
            value={stats.terminees}
            subtitle="Opérations clôturées"
            icon={CheckCircle2}
            tone="success"
          />
        </div>
      </div>

      <div className="row g-4">
        {canManage && (
          <div className="col-lg-4">
            <div className="eco-card p-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <div
                  className="rounded-3 d-flex align-items-center justify-content-center"
                  style={{ width: 34, height: 34, backgroundColor: '#ecfdf5', color: '#059669' }}
                >
                  {editingId ? <Edit3 size={16} /> : <Plus size={16} />}
                </div>
                <h2 className="h6 fw-bold mb-0">
                  {editingId ? 'Modifier la maintenance' : 'Planifier une maintenance'}
                </h2>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="mCamion" className="form-label small fw-semibold">
                    Camion concerné *
                  </label>
                  <select
                    id="mCamion"
                    className="form-select"
                    value={form.camionId}
                    onChange={(e) => setForm((p) => ({ ...p, camionId: e.target.value }))}
                    disabled={Boolean(editingId)}
                    required
                  >
                    <option value="">Sélectionner un camion...</option>
                    {camions.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.immatriculation} ({c.etat})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label htmlFor="mType" className="form-label small fw-semibold">
                      Type *
                    </label>
                    <select
                      id="mType"
                      className="form-select"
                      value={form.type}
                      onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                    >
                      {TYPE_OPTIONS.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6">
                    <label htmlFor="mStatut" className="form-label small fw-semibold">
                      Statut
                    </label>
                    <select
                      id="mStatut"
                      className="form-select"
                      value={form.statut}
                      onChange={(e) => setForm((p) => ({ ...p, statut: e.target.value }))}
                    >
                      {STATUT_OPTIONS.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label htmlFor="mDebut" className="form-label small fw-semibold">
                      Date début *
                    </label>
                    <input
                      id="mDebut"
                      type="date"
                      className="form-control"
                      value={form.dateDebut}
                      onChange={(e) => setForm((p) => ({ ...p, dateDebut: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label htmlFor="mFin" className="form-label small fw-semibold">
                      Fin prévue
                    </label>
                    <input
                      id="mFin"
                      type="date"
                      className="form-control"
                      value={form.dateFinPrevue}
                      onChange={(e) => setForm((p) => ({ ...p, dateFinPrevue: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="mCout" className="form-label small fw-semibold">
                    Coût estimé (DT)
                  </label>
                  <input
                    id="mCout"
                    type="number"
                    min={0}
                    step="any"
                    className="form-control"
                    value={form.cout}
                    onChange={(e) => setForm((p) => ({ ...p, cout: e.target.value }))}
                  />
                </div>

                <div className="mb-4">
                  <label htmlFor="mDesc" className="form-label small fw-semibold">
                    Description / Travaux *
                  </label>
                  <textarea
                    id="mDesc"
                    className="form-control"
                    rows={3}
                    placeholder="Vidange, système hydraulique, freins..."
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    required
                  />
                </div>

                <div className="d-flex gap-2">
                  <button type="submit" className="btn btn-eco flex-grow-1" disabled={submitting}>
                    {submitting
                      ? 'Enregistrement...'
                      : editingId
                        ? 'Mettre à jour'
                        : 'Enregistrer'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={resetForm}
                    >
                      Annuler
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        )}

        <div className={canManage ? 'col-lg-8' : 'col-12'}>
          <div className="eco-card overflow-hidden">
            <div className="p-3 bg-white border-bottom">
              <div className="row g-2">
                <div className="col-md-4">
                  <select
                    className="form-select form-select-sm"
                    value={camionFilter}
                    onChange={(e) => {
                      setCamionFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Tous les camions</option>
                    {camions.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.immatriculation}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-4">
                  <select
                    className="form-select form-select-sm"
                    value={typeFilter}
                    onChange={(e) => {
                      setTypeFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Tous les types</option>
                    {TYPE_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-4">
                  <select
                    className="form-select form-select-sm"
                    value={statutFilter}
                    onChange={(e) => {
                      setStatutFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Tous les statuts</option>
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
                <span className="text-muted small">Chargement des maintenances...</span>
              </div>
            ) : maintenances.length === 0 ? (
              <EmptyState
                icon={Wrench}
                title="Aucune maintenance trouvée"
                description="Planifiez une maintenance ou ajustez vos filtres."
              />
            ) : (
              <div className="table-responsive">
                <table className="table eco-table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Camion & Type</th>
                      <th>Dates</th>
                      <th>Coût</th>
                      <th>Statut</th>
                      {canManage && <th className="text-end">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {maintenances.map((m) => {
                      const badge = STATUT_MAP[m.statut] || STATUT_MAP.planifiee;
                      return (
                        <tr key={m._id}>
                          <td>
                            <div className="fw-bold text-dark">
                              {m.camionId?.immatriculation || '—'} • {TYPE_MAP[m.type] || m.type}
                            </div>
                            <div className="text-muted small">{m.description}</div>
                          </td>
                          <td className="small">
                            <div>Début : {toInputDate(m.dateDebut)}</div>
                            <div className="text-muted">
                              Fin : {toInputDate(m.dateFinReelle || m.dateFinPrevue) || '—'}
                            </div>
                          </td>
                          <td className="small fw-semibold">
                            {Number(m.cout || 0).toLocaleString('fr-FR')} DT
                          </td>
                          <td>
                            <span className={`badge rounded-pill px-3 ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </td>
                          {canManage && (
                            <td className="text-end">
                              <div className="btn-group btn-group-sm">
                                {m.statut === 'planifiee' && (
                                  <button
                                    type="button"
                                    className="btn btn-outline-warning"
                                    onClick={() => handleQuickStatus(m, 'en_cours')}
                                    title="Démarrer (passe le camion en maintenance)"
                                  >
                                    <Play size={13} />
                                  </button>
                                )}
                                {(m.statut === 'planifiee' || m.statut === 'en_cours') && (
                                  <>
                                    <button
                                      type="button"
                                      className="btn btn-outline-success"
                                      onClick={() => handleQuickStatus(m, 'terminee')}
                                      title="Clôturer"
                                    >
                                      <CheckCircle2 size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-outline-secondary"
                                      onClick={() => handleQuickStatus(m, 'annulee')}
                                      title="Annuler"
                                    >
                                      <XCircle size={13} />
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-outline-primary"
                                  onClick={() => handleEdit(m)}
                                  title="Modifier"
                                >
                                  <Edit3 size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline-danger"
                                  onClick={() => setToDelete(m)}
                                  title="Supprimer"
                                >
                                  <Trash2 size={13} />
                                </button>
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
        </div>
      </div>

      <ConfirmModal
        open={Boolean(toDelete)}
        title="Supprimer la maintenance"
        message="Voulez-vous vraiment supprimer cet enregistrement de maintenance ? Il est recommandé de privilégier le statut Annulée pour conserver l'historique."
        confirmLabel="Supprimer"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
