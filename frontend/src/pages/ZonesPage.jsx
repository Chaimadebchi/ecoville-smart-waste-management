import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  MapPin,
  Plus,
  Power,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { createZone, deleteZone, getZones, updateZone } from '../services/zoneService';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';

const INITIAL_FORM = {
  code: '',
  nom: '',
  description: '',
  actif: true,
};

export default function ZonesPage() {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const canManage = [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);

  const [zones, setZones] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [actifFilter, setActifFilter] = useState('');
  const [page, setPage] = useState(1);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [zoneToDelete, setZoneToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadZones = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getZones({ search, actif: actifFilter, page, limit: 10 });
      setZones(res.data?.zones || []);
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, actifFilter, page, showError]);

  useEffect(() => {
    loadZones();
  }, [loadZones]);

  const stats = useMemo(() => {
    const activeCount = zones.filter((z) => z.actif).length;
    return {
      total: pagination.total || zones.length,
      active: activeCount,
      inactive: zones.length - activeCount,
    };
  }, [zones, pagination.total]);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editingId) {
        await updateZone(editingId, form);
        showSuccess('Zone mise à jour avec succès.');
      } else {
        await createZone(form);
        showSuccess('Zone créée avec succès.');
      }
      resetForm();
      await loadZones();
    } catch (err) {
      showError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (zone) => {
    setEditingId(zone._id);
    setForm({
      code: zone.code || '',
      nom: zone.nom || '',
      description: zone.description || '',
      actif: Boolean(zone.actif),
    });
  };

  const handleToggleActif = async (zone) => {
    try {
      await updateZone(zone._id, { actif: !zone.actif });
      showSuccess(`Zone ${zone.code} ${zone.actif ? 'désactivée' : 'activée'}.`);
      await loadZones();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!zoneToDelete) return;
    setDeleting(true);
    try {
      await deleteZone(zoneToDelete._id);
      showSuccess(`Zone ${zoneToDelete.code} supprimée.`);
      if (editingId === zoneToDelete._id) resetForm();
      setZoneToDelete(null);
      await loadZones();
    } catch (err) {
      showError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      {/* Cartes statistiques */}
      <div className="row g-3">
        <div className="col-sm-4">
          <StatCard
            title="Total des zones"
            value={stats.total}
            subtitle="Zones enregistrées"
            icon={MapPin}
            tone="forest"
          />
        </div>
        <div className="col-sm-4">
          <StatCard
            title="Zones actives (page)"
            value={stats.active}
            subtitle="Couvertes par les tournées"
            icon={CheckCircle2}
            tone="success"
          />
        </div>
        <div className="col-sm-4">
          <StatCard
            title="Zones inactives (page)"
            value={stats.inactive}
            subtitle="Hors service temporaire"
            icon={XCircle}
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
                  {editingId ? 'Modifier la zone' : 'Nouvelle zone'}
                </h2>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="zoneCode" className="form-label small fw-semibold">
                    Code *
                  </label>
                  <input
                    id="zoneCode"
                    type="text"
                    className="form-control"
                    placeholder="Ex: ZN-CENTRE"
                    value={form.code}
                    onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                    minLength={2}
                    maxLength={30}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="zoneNom" className="form-label small fw-semibold">
                    Nom *
                  </label>
                  <input
                    id="zoneNom"
                    type="text"
                    className="form-control"
                    placeholder="Ex: Centre Ville"
                    value={form.nom}
                    onChange={(e) => setForm((p) => ({ ...p, nom: e.target.value }))}
                    minLength={2}
                    maxLength={100}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="zoneDesc" className="form-label small fw-semibold">
                    Description
                  </label>
                  <textarea
                    id="zoneDesc"
                    className="form-control"
                    rows={3}
                    placeholder="Périmètre, quartiers desservis..."
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  />
                </div>

                <div className="form-check form-switch mb-4">
                  <input
                    id="zoneActif"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.actif}
                    onChange={(e) => setForm((p) => ({ ...p, actif: e.target.checked }))}
                  />
                  <label htmlFor="zoneActif" className="form-check-label small fw-medium">
                    Zone active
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
                        : 'Créer la zone'}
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
                <div className="col-sm-7">
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <Search size={15} />
                    </span>
                    <input
                      type="search"
                      className="form-control border-start-0"
                      placeholder="Rechercher par code, nom ou description..."
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                    />
                  </div>
                </div>
                <div className="col-sm-5">
                  <select
                    className="form-select form-select-sm"
                    value={actifFilter}
                    onChange={(e) => {
                      setActifFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Tous les statuts</option>
                    <option value="true">Zones actives uniquement</option>
                    <option value="false">Zones inactives uniquement</option>
                  </select>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success spinner-border-sm me-2" />
                <span className="text-muted small">Chargement des zones...</span>
              </div>
            ) : zones.length === 0 ? (
              <EmptyState
                icon={MapPin}
                title="Aucune zone trouvée"
                description="Aucune zone municipale ne correspond à votre recherche ou aucun secteur n'a encore été créé."
              />
            ) : (
              <div className="table-responsive">
                <table className="table eco-table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Nom</th>
                      <th>Description</th>
                      <th>Statut</th>
                      {canManage && <th className="text-end">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {zones.map((zone) => (
                      <tr key={zone._id}>
                        <td>
                          <span className="fw-bold text-dark">{zone.code}</span>
                        </td>
                        <td className="fw-medium">{zone.nom}</td>
                        <td className="text-muted small">{zone.description || '—'}</td>
                        <td>
                          <span
                            className={`badge rounded-pill px-3 ${
                              zone.actif
                                ? 'bg-success bg-opacity-10 text-success'
                                : 'bg-secondary bg-opacity-10 text-secondary'
                            }`}
                          >
                            {zone.actif ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        {canManage && (
                          <td className="text-end">
                            <div className="btn-group btn-group-sm">
                              <button
                                type="button"
                                className="btn btn-outline-primary d-inline-flex align-items-center gap-1"
                                onClick={() => handleEdit(zone)}
                                title="Modifier"
                              >
                                <Edit3 size={14} />
                                <span className="d-none d-xl-inline">Modifier</span>
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-warning d-inline-flex align-items-center gap-1"
                                onClick={() => handleToggleActif(zone)}
                                title={zone.actif ? 'Désactiver' : 'Activer'}
                              >
                                <Power size={14} />
                                <span className="d-none d-xl-inline">
                                  {zone.actif ? 'Désactiver' : 'Activer'}
                                </span>
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-danger d-inline-flex align-items-center gap-1"
                                onClick={() => setZoneToDelete(zone)}
                                title="Supprimer"
                              >
                                <Trash2 size={14} />
                                <span className="d-none d-xl-inline">Supprimer</span>
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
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
        open={Boolean(zoneToDelete)}
        title="Supprimer la zone"
        message={
          zoneToDelete
            ? `Voulez-vous vraiment supprimer la zone ${zoneToDelete.code} (${zoneToDelete.nom}) ? Cette action est irréversible.`
            : ''
        }
        confirmLabel="Supprimer"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setZoneToDelete(null)}
      />
    </div>
  );
}
