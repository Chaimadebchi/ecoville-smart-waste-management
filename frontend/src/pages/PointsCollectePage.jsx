import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  MapPin,
  MapPinned,
  Plus,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getZones } from '../services/zoneService';
import {
  createPointCollecte,
  deletePointCollecte,
  getPointsCollecte,
  updatePointCollecte,
} from '../services/pointCollecteService';
import { extractLatLng, getOpenStreetMapUrl, toGeoJsonPoint } from '../utils/geo';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';

const INITIAL_FORM = {
  code: '',
  nom: '',
  adresse: '',
  zoneId: '',
  latitude: '',
  longitude: '',
  statut: 'actif',
  description: '',
};

const STATUT_BADGES = {
  actif: { label: 'Actif', cls: 'bg-success bg-opacity-10 text-success' },
  maintenance: { label: 'Maintenance', cls: 'bg-warning bg-opacity-10 text-warning' },
  inactif: { label: 'Inactif', cls: 'bg-secondary bg-opacity-10 text-secondary' },
};

export default function PointsCollectePage() {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const canManage = [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);

  const [points, setPoints] = useState([]);
  const [zones, setZones] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [statutFilter, setStatutFilter] = useState('');
  const [page, setPage] = useState(1);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [pointToDelete, setPointToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadZones = useCallback(async () => {
    try {
      const res = await getZones({ limit: 100 });
      setZones(res.data?.zones || []);
    } catch (err) {
      showError(err.message);
    }
  }, [showError]);

  const loadPoints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPointsCollecte({
        search,
        zoneId: zoneFilter,
        statut: statutFilter,
        page,
        limit: 10,
      });
      setPoints(res.data?.points || []);
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, zoneFilter, statutFilter, page, showError]);

  useEffect(() => {
    loadZones();
  }, [loadZones]);

  useEffect(() => {
    loadPoints();
  }, [loadPoints]);

  const activeZones = useMemo(() => zones.filter((z) => z.actif), [zones]);

  const stats = useMemo(() => {
    const active = points.filter((p) => p.statut === 'actif').length;
    const maint = points.filter((p) => p.statut !== 'actif').length;
    return {
      total: pagination.total || points.length,
      active,
      maint,
    };
  }, [points, pagination.total]);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const code = form.code.trim().toUpperCase();
    const nom = form.nom.trim();
    const adresse = form.adresse.trim();

    if (code.length < 2 || code.length > 30) {
      showError('Le code doit contenir entre 2 et 30 caractères.');
      return;
    }
    if (nom.length < 2 || nom.length > 120) {
      showError('Le nom doit contenir entre 2 et 120 caractères.');
      return;
    }
    if (!adresse) {
      showError("L'adresse du point de collecte est obligatoire.");
      return;
    }
    if (!form.zoneId) {
      showError('Veuillez sélectionner une zone active (RG08).');
      return;
    }

    const localisation = toGeoJsonPoint(form.latitude, form.longitude);
    if (!localisation) {
      showError(
        'Coordonnées GPS invalides : latitude entre -90 et 90, longitude entre -180 et 180.'
      );
      return;
    }

    setSubmitting(true);
    const payload = {
      code,
      nom,
      adresse,
      zoneId: form.zoneId,
      localisation,
      statut: form.statut,
      description: form.description.trim(),
    };

    try {
      if (editingId) {
        await updatePointCollecte(editingId, payload);
        showSuccess('Point de collecte mis à jour avec succès.');
      } else {
        await createPointCollecte(payload);
        showSuccess('Point de collecte créé avec succès.');
      }
      resetForm();
      await loadPoints();
    } catch (err) {
      showError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (pt) => {
    const pos = extractLatLng(pt.localisation);
    setEditingId(pt._id);
    setForm({
      code: pt.code || '',
      nom: pt.nom || '',
      adresse: pt.adresse || '',
      zoneId: pt.zoneId?._id || pt.zoneId || '',
      longitude: pos ? String(pos.lng) : '',
      latitude: pos ? String(pos.lat) : '',
      statut: pt.statut || 'actif',
      description: pt.description || '',
    });
  };

  const handleConfirmDelete = async () => {
    if (!pointToDelete) return;
    setDeleting(true);
    try {
      await deletePointCollecte(pointToDelete._id);
      showSuccess(`Point ${pointToDelete.code} supprimé.`);
      if (editingId === pointToDelete._id) resetForm();
      setPointToDelete(null);
      await loadPoints();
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
            title="Total points de collecte"
            value={stats.total}
            subtitle="Points géolocalisés (GeoJSON)"
            icon={MapPinned}
            tone="forest"
          />
        </div>
        <div className="col-sm-4">
          <StatCard
            title="Points actifs (page)"
            value={stats.active}
            subtitle="Disponibles pour les tournées"
            icon={CheckCircle2}
            tone="success"
          />
        </div>
        <div className="col-sm-4">
          <StatCard
            title="Maintenance / Inactifs"
            value={stats.maint}
            subtitle="Points suspendus sur la page"
            icon={Wrench}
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
                  {editingId ? 'Modifier le point' : 'Nouveau point de collecte'}
                </h2>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="row g-2 mb-3">
                  <div className="col-sm-5">
                    <label htmlFor="ptCode" className="form-label small fw-semibold">
                      Code *
                    </label>
                    <input
                      id="ptCode"
                      type="text"
                      className="form-control"
                      placeholder="PT-001"
                      value={form.code}
                      onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                      minLength={2}
                      maxLength={30}
                      required
                    />
                  </div>
                  <div className="col-sm-7">
                    <label htmlFor="ptNom" className="form-label small fw-semibold">
                      Nom *
                    </label>
                    <input
                      id="ptNom"
                      type="text"
                      className="form-control"
                      placeholder="Place Pasteur"
                      value={form.nom}
                      onChange={(e) => setForm((p) => ({ ...p, nom: e.target.value }))}
                      minLength={2}
                      maxLength={120}
                      required
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="ptAdresse" className="form-label small fw-semibold">
                    Adresse *
                  </label>
                  <input
                    id="ptAdresse"
                    type="text"
                    className="form-control"
                    placeholder="Avenue Habib Bourguiba"
                    value={form.adresse}
                    onChange={(e) => setForm((p) => ({ ...p, adresse: e.target.value }))}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="ptZone" className="form-label small fw-semibold">
                    Zone active (RG08) *
                  </label>
                  <select
                    id="ptZone"
                    className="form-select"
                    value={form.zoneId}
                    onChange={(e) => setForm((p) => ({ ...p, zoneId: e.target.value }))}
                    required
                  >
                    <option value="">Sélectionner une zone active...</option>
                    {activeZones.map((z) => (
                      <option key={z._id} value={z._id}>
                        {z.code} — {z.nom}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label htmlFor="ptLat" className="form-label small fw-semibold">
                      Latitude *
                    </label>
                    <input
                      id="ptLat"
                      type="number"
                      step="any"
                      min={-90}
                      max={90}
                      className="form-control"
                      placeholder="36.8065"
                      value={form.latitude}
                      onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label htmlFor="ptLng" className="form-label small fw-semibold">
                      Longitude *
                    </label>
                    <input
                      id="ptLng"
                      type="number"
                      step="any"
                      min={-180}
                      max={180}
                      className="form-control"
                      placeholder="10.1815"
                      value={form.longitude}
                      onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="ptStatut" className="form-label small fw-semibold">
                    Statut
                  </label>
                  <select
                    id="ptStatut"
                    className="form-select"
                    value={form.statut}
                    onChange={(e) => setForm((p) => ({ ...p, statut: e.target.value }))}
                  >
                    <option value="actif">Actif</option>
                    <option value="maintenance">En maintenance</option>
                    <option value="inactif">Inactif</option>
                  </select>
                </div>

                <div className="mb-4">
                  <label htmlFor="ptDesc" className="form-label small fw-semibold">
                    Description
                  </label>
                  <textarea
                    id="ptDesc"
                    className="form-control"
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  />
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
                        : 'Créer le point'}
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
                <div className="col-md-5">
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <Search size={15} />
                    </span>
                    <input
                      type="search"
                      className="form-control border-start-0"
                      placeholder="Rechercher code, nom, adresse..."
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                    />
                  </div>
                </div>
                <div className="col-md-4">
                  <select
                    className="form-select form-select-sm"
                    value={zoneFilter}
                    onChange={(e) => {
                      setZoneFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Toutes les zones</option>
                    {zones.map((z) => (
                      <option key={z._id} value={z._id}>
                        {z.code} — {z.nom}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3">
                  <select
                    className="form-select form-select-sm"
                    value={statutFilter}
                    onChange={(e) => {
                      setStatutFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Tous statuts</option>
                    <option value="actif">Actif</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="inactif">Inactif</option>
                  </select>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success spinner-border-sm me-2" />
                <span className="text-muted small">Chargement des points de collecte...</span>
              </div>
            ) : points.length === 0 ? (
              <EmptyState
                icon={MapPin}
                title="Aucun point de collecte trouvé"
                description="Créez un premier point de collecte rattaché à une zone active ou modifiez vos filtres."
              />
            ) : (
              <div className="table-responsive">
                <table className="table eco-table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Point</th>
                      <th>Zone</th>
                      <th>GPS (Lat, Lng)</th>
                      <th>Statut</th>
                      {canManage && <th className="text-end">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {points.map((pt) => {
                      const pos = extractLatLng(pt.localisation);
                      const badge = STATUT_BADGES[pt.statut] || STATUT_BADGES.actif;
                      return (
                        <tr key={pt._id}>
                          <td>
                            <div className="fw-bold text-dark">
                              {pt.code} — {pt.nom}
                            </div>
                            <div className="text-muted small">{pt.adresse}</div>
                          </td>
                          <td className="small">
                            {pt.zoneId ? (
                              <span className="fw-medium">
                                {pt.zoneId.code} ({pt.zoneId.nom})
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="small text-muted">
                            {pos ? (
                              <a
                                href={getOpenStreetMapUrl(pos.lat, pos.lng)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-decoration-none text-success d-inline-flex align-items-center gap-1"
                                title="Prévisualiser sur OpenStreetMap (préparation Leaflet)"
                              >
                                <span>
                                  {pos.lat.toFixed(4)}, {pos.lng.toFixed(4)}
                                </span>
                                <ExternalLink size={12} />
                              </a>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td>
                            <span className={`badge rounded-pill px-3 ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </td>
                          {canManage && (
                            <td className="text-end">
                              <div className="btn-group btn-group-sm">
                                <button
                                  type="button"
                                  className="btn btn-outline-primary d-inline-flex align-items-center gap-1"
                                  onClick={() => handleEdit(pt)}
                                  title="Modifier"
                                >
                                  <Edit3 size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline-danger d-inline-flex align-items-center gap-1"
                                  onClick={() => setPointToDelete(pt)}
                                  title="Supprimer"
                                >
                                  <Trash2 size={14} />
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
        open={Boolean(pointToDelete)}
        title="Supprimer le point de collecte"
        message={
          pointToDelete
            ? `Voulez-vous vraiment supprimer le point ${pointToDelete.code} (${pointToDelete.nom}) ?`
            : ''
        }
        confirmLabel="Supprimer"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPointToDelete(null)}
      />
    </div>
  );
}
