import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getPointsCollecte } from '../services/pointCollecteService';
import { createBac, deleteBac, getBacs, updateBac } from '../services/bacService';
import { getReleves } from '../services/releveService';
import { extractLatLng, getOpenStreetMapUrl } from '../utils/geo';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';

const INITIAL_FORM = {
  code: '',
  pointCollecteId: '',
  type: 'ordures_menageres',
  capaciteLitres: '660',
  niveauRemplissage: '0',
  etat: 'operationnel',
  disponible: true,
  emplacementPrecision: '',
};

const TYPE_OPTIONS = [
  { value: 'ordures_menageres', label: 'Ordures ménagères', cls: 'bg-secondary bg-opacity-10 text-secondary' },
  { value: 'recyclable', label: 'Recyclable', cls: 'bg-primary bg-opacity-10 text-primary' },
  { value: 'verre', label: 'Verre', cls: 'bg-info bg-opacity-10 text-info' },
  { value: 'organique', label: 'Organique', cls: 'bg-success bg-opacity-10 text-success' },
];

const ETAT_OPTIONS = [
  { value: 'operationnel', label: 'Opérationnel', cls: 'bg-success bg-opacity-10 text-success' },
  { value: 'endommage', label: 'Endommagé', cls: 'bg-danger bg-opacity-10 text-danger' },
  { value: 'maintenance', label: 'Maintenance', cls: 'bg-warning bg-opacity-10 text-warning' },
  { value: 'hors_service', label: 'Hors service', cls: 'bg-dark bg-opacity-10 text-dark' },
];

const TYPE_MAP = Object.fromEntries(TYPE_OPTIONS.map((t) => [t.value, t]));
const ETAT_MAP = Object.fromEntries(ETAT_OPTIONS.map((e) => [e.value, e]));

const getFillBarColor = (niveau) => {
  if (niveau >= 85) return 'bg-danger';
  if (niveau >= 60) return 'bg-warning';
  return 'bg-success';
};

export default function BacsPage() {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const canManage = [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);

  const [bacs, setBacs] = useState([]);
  const [points, setPoints] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [pointFilter, setPointFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [etatFilter, setEtatFilter] = useState('');
  const [disponibleFilter, setDisponibleFilter] = useState('');
  const [fillFilter, setFillFilter] = useState('');
  const [page, setPage] = useState(1);

  const [selectedBac, setSelectedBac] = useState(null);
  const [bacHistory, setBacHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const canViewHistory = [ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(
    user?.role
  );

  const openBacDetail = async (bac) => {
    setSelectedBac(bac);
    if (!canViewHistory) {
      setBacHistory([]);
      return;
    }
    setLoadingHistory(true);
    try {
      const res = await getReleves({ bacId: bac._id, limit: 8 });
      setBacHistory(res.data?.releves || []);
    } catch {
      setBacHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const displayedBacs = useMemo(() => {
    if (!fillFilter) return bacs;
    return bacs.filter((b) => {
      const n = Number(b.niveauRemplissage || 0);
      if (fillFilter === 'low') return n < 60;
      if (fillFilter === 'medium') return n >= 60 && n < 80;
      if (fillFilter === 'high') return n >= 80;
      return true;
    });
  }, [bacs, fillFilter]);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [bacToDelete, setBacToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPoints = useCallback(async () => {
    try {
      const res = await getPointsCollecte({ limit: 100 });
      setPoints(res.data?.points || []);
    } catch (err) {
      showError(err.message);
    }
  }, [showError]);

  const loadBacs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getBacs({
        search,
        pointCollecteId: pointFilter,
        type: typeFilter,
        etat: etatFilter,
        disponible: disponibleFilter,
        page,
        limit: 10,
      });
      setBacs(res.data?.bacs || []);
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, pointFilter, typeFilter, etatFilter, disponibleFilter, page, showError]);

  useEffect(() => {
    loadPoints();
  }, [loadPoints]);

  useEffect(() => {
    loadBacs();
  }, [loadBacs]);

  const stats = useMemo(() => {
    const operationnels = bacs.filter((b) => b.etat === 'operationnel' && b.disponible).length;
    const critiques = bacs.filter((b) => b.niveauRemplissage >= 80 || b.etat !== 'operationnel').length;
    return {
      total: pagination.total || bacs.length,
      operationnels,
      critiques,
    };
  }, [bacs, pagination.total]);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const code = form.code.trim().toUpperCase();
    const capacite = Number(form.capaciteLitres);
    const niveau = Number(form.niveauRemplissage);

    if (code.length < 2 || code.length > 30) {
      showError('Le code du bac doit contenir entre 2 et 30 caractères.');
      return;
    }
    if (!form.pointCollecteId) {
      showError('Veuillez associer le bac à un point de collecte valide.');
      return;
    }
    if (Number.isNaN(capacite) || capacite < 1) {
      showError('La capacité en litres doit être supérieure ou égale à 1.');
      return;
    }
    if (Number.isNaN(niveau) || niveau < 0 || niveau > 100) {
      showError('Le niveau de remplissage doit être compris entre 0 et 100 %.');
      return;
    }

    setSubmitting(true);
    const payload = {
      code,
      pointCollecteId: form.pointCollecteId,
      type: form.type,
      capaciteLitres: capacite,
      niveauRemplissage: niveau,
      etat: form.etat,
      disponible: Boolean(form.disponible),
      emplacementPrecision: form.emplacementPrecision.trim(),
    };

    try {
      if (editingId) {
        await updateBac(editingId, payload);
        showSuccess('Bac mis à jour avec succès.');
      } else {
        await createBac(payload);
        showSuccess('Bac créé avec succès.');
      }
      resetForm();
      await loadBacs();
    } catch (err) {
      showError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (bac) => {
    setEditingId(bac._id);
    setForm({
      code: bac.code || '',
      pointCollecteId: bac.pointCollecteId?._id || bac.pointCollecteId || '',
      type: bac.type || 'ordures_menageres',
      capaciteLitres: bac.capaciteLitres !== undefined ? String(bac.capaciteLitres) : '660',
      niveauRemplissage: bac.niveauRemplissage !== undefined ? String(bac.niveauRemplissage) : '0',
      etat: bac.etat || 'operationnel',
      disponible: bac.disponible !== undefined ? Boolean(bac.disponible) : true,
      emplacementPrecision: bac.emplacementPrecision || '',
    });
  };

  const handleConfirmDelete = async () => {
    if (!bacToDelete) return;
    setDeleting(true);
    try {
      await deleteBac(bacToDelete._id);
      showSuccess(`Bac ${bacToDelete.code} supprimé.`);
      if (editingId === bacToDelete._id) resetForm();
      setBacToDelete(null);
      await loadBacs();
    } catch (err) {
      showError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-sm-4">
          <StatCard
            title="Total des bacs"
            value={stats.total}
            subtitle="Conteneurs enregistrés"
            icon={Trash2}
            tone="forest"
          />
        </div>
        <div className="col-sm-4">
          <StatCard
            title="Opérationnels (page)"
            value={stats.operationnels}
            subtitle="Disponibles pour collecte"
            icon={CheckCircle2}
            tone="success"
          />
        </div>
        <div className="col-sm-4">
          <StatCard
            title="À surveiller (page)"
            value={stats.critiques}
            subtitle="Remplissage ≥ 80% ou incident"
            icon={AlertTriangle}
            tone="warning"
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
                  {editingId ? 'Modifier le bac' : 'Nouveau bac'}
                </h2>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="row g-2 mb-3">
                  <div className="col-sm-5">
                    <label htmlFor="bacCode" className="form-label small fw-semibold">
                      Code *
                    </label>
                    <input
                      id="bacCode"
                      type="text"
                      className="form-control"
                      placeholder="BAC-001"
                      value={form.code}
                      onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                      minLength={2}
                      maxLength={30}
                      required
                    />
                  </div>
                  <div className="col-sm-7">
                    <label htmlFor="bacType" className="form-label small fw-semibold">
                      Type de déchet *
                    </label>
                    <select
                      id="bacType"
                      className="form-select"
                      value={form.type}
                      onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                      required
                    >
                      {TYPE_OPTIONS.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="bacPoint" className="form-label small fw-semibold">
                    Point de collecte associé *
                  </label>
                  <select
                    id="bacPoint"
                    className="form-select"
                    value={form.pointCollecteId}
                    onChange={(e) => setForm((p) => ({ ...p, pointCollecteId: e.target.value }))}
                    required
                  >
                    <option value="">Sélectionner un point de collecte...</option>
                    {points.map((pt) => (
                      <option key={pt._id} value={pt._id}>
                        {pt.code} — {pt.nom} {pt.zoneId ? `(${pt.zoneId.code})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label htmlFor="bacCap" className="form-label small fw-semibold">
                      Capacité (L) *
                    </label>
                    <input
                      id="bacCap"
                      type="number"
                      min={1}
                      step={1}
                      className="form-control"
                      placeholder="660"
                      value={form.capaciteLitres}
                      onChange={(e) => setForm((p) => ({ ...p, capaciteLitres: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label htmlFor="bacNiv" className="form-label small fw-semibold">
                      Remplissage (%)
                    </label>
                    <input
                      id="bacNiv"
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      className="form-control"
                      value={form.niveauRemplissage}
                      onChange={(e) => setForm((p) => ({ ...p, niveauRemplissage: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="bacEtat" className="form-label small fw-semibold">
                    État
                  </label>
                  <select
                    id="bacEtat"
                    className="form-select"
                    value={form.etat}
                    onChange={(e) => setForm((p) => ({ ...p, etat: e.target.value }))}
                  >
                    {ETAT_OPTIONS.map((et) => (
                      <option key={et.value} value={et.value}>
                        {et.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-3">
                  <label htmlFor="bacEmp" className="form-label small fw-semibold">
                    Précision d’emplacement
                  </label>
                  <input
                    id="bacEmp"
                    type="text"
                    className="form-control"
                    placeholder="Ex. Côté nord entrée principale"
                    value={form.emplacementPrecision}
                    onChange={(e) => setForm((p) => ({ ...p, emplacementPrecision: e.target.value }))}
                  />
                </div>

                <div className="form-check form-switch mb-4">
                  <input
                    id="bacDisp"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.disponible}
                    onChange={(e) => setForm((p) => ({ ...p, disponible: e.target.checked }))}
                  />
                  <label htmlFor="bacDisp" className="form-check-label small fw-medium">
                    Bac disponible pour la collecte
                  </label>
                </div>

                <div className="d-flex gap-2">
                  <button
                    type="submit"
                    className="btn btn-eco flex-grow-1"
                    disabled={submitting}
                  >
                    {submitting
                      ? 'Enregistrement...'
                      : editingId
                        ? 'Mettre à jour'
                        : 'Créer le bac'}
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
              <div className="row g-2 align-items-center">
                <div className="col-md-4">
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <Search size={15} />
                    </span>
                    <input
                      type="search"
                      className="form-control border-start-0"
                      placeholder="Rechercher code, emplacement..."
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                    />
                  </div>
                </div>
                <div className="col-md-3">
                  <select
                    className="form-select form-select-sm"
                    value={pointFilter}
                    onChange={(e) => {
                      setPointFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Tous les points</option>
                    {points.map((pt) => (
                      <option key={pt._id} value={pt._id}>
                        {pt.code} — {pt.nom}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-2">
                  <select
                    className="form-select form-select-sm"
                    value={typeFilter}
                    onChange={(e) => {
                      setTypeFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Tous types</option>
                    {TYPE_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3 d-flex gap-1">
                  <select
                    className="form-select form-select-sm"
                    value={etatFilter}
                    onChange={(e) => {
                      setEtatFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Tous états</option>
                    {ETAT_OPTIONS.map((et) => (
                      <option key={et.value} value={et.value}>
                        {et.label}
                      </option>
                    ))}
                  </select>
                  <select
                    className="form-select form-select-sm"
                    value={fillFilter}
                    onChange={(e) => setFillFilter(e.target.value)}
                    aria-label="Filtrer par taux de remplissage"
                  >
                    <option value="">Niveau</option>
                    <option value="low">0–59%</option>
                    <option value="medium">60–79%</option>
                    <option value="high">≥ 80%</option>
                  </select>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success spinner-border-sm me-2" />
                <span className="text-muted small">Chargement des bacs...</span>
              </div>
            ) : displayedBacs.length === 0 ? (
              <EmptyState
                icon={Trash2}
                title="Aucun bac trouvé"
                description="Ajoutez un bac rattaché à un point de collecte ou ajustez vos filtres."
              />
            ) : (
              <div className="table-responsive">
                <table className="table eco-table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Bac & Type</th>
                      <th>Point de collecte</th>
                      <th>Capacité / Niveau</th>
                      <th>État & Dispo</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedBacs.map((bac) => {
                      const typeInfo = TYPE_MAP[bac.type] || { label: bac.type, cls: 'bg-light text-dark' };
                      const etatInfo = ETAT_MAP[bac.etat] || ETAT_MAP.operationnel;
                      const pt = bac.pointCollecteId;
                      const pos = extractLatLng(pt?.localisation);
                      const niveau = Math.min(100, Math.max(0, Number(bac.niveauRemplissage || 0)));

                      return (
                        <tr key={bac._id}>
                          <td>
                            <div className="fw-bold text-dark">{bac.code}</div>
                            <span className={`badge rounded-pill mt-1 ${typeInfo.cls}`}>
                              {typeInfo.label}
                            </span>
                            {bac.emplacementPrecision && (
                              <div className="text-muted small mt-1">{bac.emplacementPrecision}</div>
                            )}
                          </td>
                          <td className="small">
                            {pt ? (
                              <div>
                                <div className="fw-medium">
                                  {pt.code} — {pt.nom}
                                </div>
                                {pt.zoneId && (
                                  <div className="text-muted">
                                    Zone : {pt.zoneId.code} ({pt.zoneId.nom})
                                  </div>
                                )}
                                {pos && (
                                  <a
                                    href={getOpenStreetMapUrl(pos.lat, pos.lng)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-decoration-none text-success d-inline-flex align-items-center gap-1 mt-1"
                                    title="Localisation du point sur OpenStreetMap (préparation Leaflet)"
                                  >
                                    <span>
                                      {pos.lat.toFixed(4)}, {pos.lng.toFixed(4)}
                                    </span>
                                    <ExternalLink size={11} />
                                  </a>
                                )}
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td style={{ minWidth: 140 }}>
                            <div className="d-flex justify-content-between small mb-1">
                              <span className="text-muted">{bac.capaciteLitres} L</span>
                              <span className="fw-semibold">{niveau}%</span>
                            </div>
                            <div className="progress" style={{ height: 6 }}>
                              <div
                                className={`progress-bar ${getFillBarColor(niveau)}`}
                                role="progressbar"
                                style={{ width: `${niveau}%` }}
                                aria-valuenow={niveau}
                                aria-valuemin={0}
                                aria-valuemax={100}
                              />
                            </div>
                          </td>
                          <td>
                            <div className="d-flex flex-column gap-1 align-items-start">
                              <span className={`badge rounded-pill px-2 ${etatInfo.cls}`}>
                                {etatInfo.label}
                              </span>
                              <span
                                className={`badge rounded-pill px-2 ${
                                  bac.disponible
                                    ? 'bg-success bg-opacity-10 text-success'
                                    : 'bg-secondary bg-opacity-10 text-secondary'
                                }`}
                              >
                                {bac.disponible ? 'Disponible' : 'Indisponible'}
                              </span>
                            </div>
                          </td>
                          <td className="text-end">
                            <div className="btn-group btn-group-sm">
                              <button
                                type="button"
                                className="btn btn-outline-success d-inline-flex align-items-center"
                                onClick={() => openBacDetail(bac)}
                                title="Fiche détail et historique"
                              >
                                <Eye size={14} />
                              </button>
                              {canManage && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-outline-primary d-inline-flex align-items-center"
                                    onClick={() => handleEdit(bac)}
                                    title="Modifier"
                                  >
                                    <Edit3 size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger d-inline-flex align-items-center"
                                    onClick={() => setBacToDelete(bac)}
                                    title="Supprimer"
                                  >
                                    <Trash2 size={14} />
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

          {selectedBac && (
            <div className="eco-card p-4 mt-4">
              <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                <div>
                  <div className="text-muted small">Fiche détail du bac</div>
                  <h3 className="h6 fw-bold mb-0">{selectedBac.code}</h3>
                  <div className="text-muted small">
                    {selectedBac.pointCollecteId?.nom} • {selectedBac.pointCollecteId?.adresse}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-link text-muted p-1"
                  onClick={() => setSelectedBac(null)}
                  aria-label="Fermer la fiche"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="row g-2 mb-3 small">
                <div className="col-4">
                  <div className="p-2 rounded bg-light border">
                    <div className="text-muted" style={{ fontSize: '0.7rem' }}>Type</div>
                    <div className="fw-semibold">{TYPE_MAP[selectedBac.type]?.label || selectedBac.type}</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 rounded bg-light border">
                    <div className="text-muted" style={{ fontSize: '0.7rem' }}>Capacité</div>
                    <div className="fw-semibold">{selectedBac.capaciteLitres} L</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 rounded bg-light border">
                    <div className="text-muted" style={{ fontSize: '0.7rem' }}>Remplissage</div>
                    <div className="fw-bold">{selectedBac.niveauRemplissage}%</div>
                  </div>
                </div>
              </div>

              {canViewHistory && (
                <div>
                  <div className="small fw-bold mb-2 d-flex align-items-center gap-1">
                    <Clock size={14} className="text-success" />
                    Historique récent des relevés
                  </div>
                  {loadingHistory ? (
                    <div className="small text-muted">Chargement des relevés...</div>
                  ) : bacHistory.length === 0 ? (
                    <div className="small text-muted">Aucun relevé historique enregistré pour ce bac.</div>
                  ) : (
                    <div className="d-flex flex-column gap-1">
                      {bacHistory.map((h) => (
                        <div key={h._id} className="d-flex justify-content-between align-items-center small py-1 border-bottom">
                          <span className="text-muted">
                            {new Date(h.dateReleve).toLocaleString('fr-FR', {
                              day: '2-digit',
                              month: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            ({h.source})
                          </span>
                          <span className="fw-bold">{h.niveau}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {canManage && (
                <div className="mt-3 pt-2 border-top">
                  <Link to="/tournees/nouvelle" className="btn btn-eco btn-sm">
                    Planifier une collecte
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(bacToDelete)}
        title="Supprimer le bac"
        message={
          bacToDelete
            ? `Voulez-vous vraiment supprimer le bac ${bacToDelete.code} ?`
            : ''
        }
        confirmLabel="Supprimer"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setBacToDelete(null)}
      />
    </div>
  );
}
