import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  Truck,
  Wrench,
  XCircle,
} from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createCamion,
  deleteCamion,
  getCamions,
  updateCamion,
} from '../services/camionService';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';

const INITIAL_FORM = {
  immatriculation: '',
  capaciteKg: '5000',
  etat: 'disponible',
  kilometrage: '0',
  marque: '',
  modele: '',
  annee: '',
  carburant: 'Diesel',
};

const ETAT_OPTIONS = [
  { value: 'disponible', label: 'Disponible (Opérationnel)', cls: 'bg-success bg-opacity-10 text-success' },
  { value: 'en_tournee', label: 'En tournée', cls: 'bg-primary bg-opacity-10 text-primary' },
  { value: 'en_maintenance', label: 'En maintenance', cls: 'bg-warning bg-opacity-10 text-warning' },
  { value: 'hors_service', label: 'Hors service', cls: 'bg-danger bg-opacity-10 text-danger' },
];

const ETAT_MAP = Object.fromEntries(ETAT_OPTIONS.map((e) => [e.value, e]));

export default function CamionsPage() {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const canManage = [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);

  const [camions, setCamions] = useState([]);
  const [allCamionsForStats, setAllCamionsForStats] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [etatFilter, setEtatFilter] = useState('');
  const [carburantFilter, setCarburantFilter] = useState('');
  const [page, setPage] = useState(1);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [camionToDelete, setCamionToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const res = await getCamions({ limit: 100 });
      setAllCamionsForStats(res.data?.camions || []);
    } catch {
      // handled in main loader
    }
  }, []);

  const loadCamions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getCamions({
        search,
        etat: etatFilter,
        page,
        limit: 10,
      });
      setCamions(res.data?.camions || []);
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, etatFilter, page, showError]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadCamions();
  }, [loadCamions]);

  const displayedCamions = useMemo(() => {
    if (!carburantFilter) return camions;
    return camions.filter(
      (c) =>
        (c.informationsTechniques?.carburant || '').toLowerCase() ===
        carburantFilter.toLowerCase()
    );
  }, [camions, carburantFilter]);

  const stats = useMemo(() => {
    const total = allCamionsForStats.length;
    const operationnels = allCamionsForStats.filter(
      (c) => c.etat === 'disponible' || c.etat === 'en_tournee'
    ).length;
    const maintenance = allCamionsForStats.filter((c) => c.etat === 'en_maintenance').length;
    const horsService = allCamionsForStats.filter((c) => c.etat === 'hors_service').length;
    return { total, operationnels, maintenance, horsService };
  }, [allCamionsForStats]);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const immatriculation = form.immatriculation.trim().toUpperCase();
    const capaciteKg = Number(form.capaciteKg);
    const kilometrage = Number(form.kilometrage || 0);
    const annee = form.annee ? Number(form.annee) : undefined;

    if (immatriculation.length < 3 || immatriculation.length > 30) {
      showError("L'immatriculation doit contenir entre 3 et 30 caractères.");
      return;
    }
    if (Number.isNaN(capaciteKg) || capaciteKg < 100) {
      showError('La capacité maximale doit être supérieure ou égale à 100 kg.');
      return;
    }
    if (Number.isNaN(kilometrage) || kilometrage < 0) {
      showError('Le kilométrage doit être supérieur ou égal à 0.');
      return;
    }
    if (annee !== undefined && (Number.isNaN(annee) || annee < 1980 || annee > 2100)) {
      showError("L'année doit être comprise entre 1980 et 2100.");
      return;
    }

    setSubmitting(true);
    const payload = {
      immatriculation,
      capaciteKg,
      etat: form.etat,
      kilometrage,
      informationsTechniques: {
        marque: form.marque.trim(),
        modele: form.modele.trim(),
        ...(annee !== undefined ? { annee } : {}),
        carburant: form.carburant.trim(),
      },
    };

    try {
      if (editingId) {
        await updateCamion(editingId, payload);
        showSuccess('Camion mis à jour avec succès.');
      } else {
        await createCamion(payload);
        showSuccess('Camion ajouté à la flotte avec succès.');
      }
      resetForm();
      await Promise.all([loadCamions(), loadStats()]);
    } catch (err) {
      showError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (camion) => {
    setEditingId(camion._id);
    setForm({
      immatriculation: camion.immatriculation || '',
      capaciteKg: String(camion.capaciteKg ?? 5000),
      etat: camion.etat || 'disponible',
      kilometrage: String(camion.kilometrage ?? 0),
      marque: camion.informationsTechniques?.marque || '',
      modele: camion.informationsTechniques?.modele || '',
      annee: camion.informationsTechniques?.annee
        ? String(camion.informationsTechniques.annee)
        : '',
      carburant: camion.informationsTechniques?.carburant || '',
    });
  };

  const handleConfirmDelete = async () => {
    if (!camionToDelete) return;
    setDeleting(true);
    try {
      await deleteCamion(camionToDelete._id);
      showSuccess(`Camion ${camionToDelete.immatriculation} supprimé.`);
      if (editingId === camionToDelete._id) resetForm();
      setCamionToDelete(null);
      await Promise.all([loadCamions(), loadStats()]);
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
            title="Total camions"
            value={stats.total}
            subtitle="Flotte municipale"
            icon={Truck}
            tone="forest"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Opérationnels"
            value={stats.operationnels}
            subtitle="Disponibles ou en tournée"
            icon={CheckCircle2}
            tone="success"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="En maintenance"
            value={stats.maintenance}
            subtitle="Indisponibles (RG02)"
            icon={Wrench}
            tone="warning"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Hors service"
            value={stats.horsService}
            subtitle="Retirés du service"
            icon={XCircle}
            tone="danger"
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
                  {editingId ? 'Modifier le camion' : 'Nouveau camion'}
                </h2>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="camImmat" className="form-label small fw-semibold">
                    Immatriculation *
                  </label>
                  <input
                    id="camImmat"
                    type="text"
                    className="form-control"
                    placeholder="Ex. 214 TU 4589"
                    value={form.immatriculation}
                    onChange={(e) => setForm((p) => ({ ...p, immatriculation: e.target.value }))}
                    minLength={3}
                    maxLength={30}
                    required
                  />
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label htmlFor="camCap" className="form-label small fw-semibold">
                      Capacité (kg) *
                    </label>
                    <input
                      id="camCap"
                      type="number"
                      min={100}
                      step={50}
                      className="form-control"
                      value={form.capaciteKg}
                      onChange={(e) => setForm((p) => ({ ...p, capaciteKg: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label htmlFor="camKm" className="form-label small fw-semibold">
                      Kilométrage
                    </label>
                    <input
                      id="camKm"
                      type="number"
                      min={0}
                      step={1}
                      className="form-control"
                      value={form.kilometrage}
                      onChange={(e) => setForm((p) => ({ ...p, kilometrage: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="camEtat" className="form-label small fw-semibold">
                    État opérationnel
                  </label>
                  <select
                    id="camEtat"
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

                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label htmlFor="camMarque" className="form-label small fw-semibold">
                      Marque
                    </label>
                    <input
                      id="camMarque"
                      type="text"
                      className="form-control"
                      placeholder="Isuzu, Iveco..."
                      value={form.marque}
                      onChange={(e) => setForm((p) => ({ ...p, marque: e.target.value }))}
                    />
                  </div>
                  <div className="col-6">
                    <label htmlFor="camModele" className="form-label small fw-semibold">
                      Modèle
                    </label>
                    <input
                      id="camModele"
                      type="text"
                      className="form-control"
                      placeholder="Benne tasseuse"
                      value={form.modele}
                      onChange={(e) => setForm((p) => ({ ...p, modele: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="row g-2 mb-4">
                  <div className="col-6">
                    <label htmlFor="camAnnee" className="form-label small fw-semibold">
                      Année
                    </label>
                    <input
                      id="camAnnee"
                      type="number"
                      min={1980}
                      max={2100}
                      className="form-control"
                      placeholder="2023"
                      value={form.annee}
                      onChange={(e) => setForm((p) => ({ ...p, annee: e.target.value }))}
                    />
                  </div>
                  <div className="col-6">
                    <label htmlFor="camCarb" className="form-label small fw-semibold">
                      Carburant / Type
                    </label>
                    <select
                      id="camCarb"
                      className="form-select"
                      value={form.carburant}
                      onChange={(e) => setForm((p) => ({ ...p, carburant: e.target.value }))}
                    >
                      <option value="">Non précisé</option>
                      <option value="Diesel">Diesel</option>
                      <option value="Électrique">Électrique</option>
                      <option value="Hybride">Hybride</option>
                      <option value="GNV">GNV</option>
                    </select>
                  </div>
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
                        : 'Ajouter le camion'}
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
                      placeholder="Rechercher immatriculation, marque, modèle..."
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
                    value={etatFilter}
                    onChange={(e) => {
                      setEtatFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Tous les états</option>
                    {ETAT_OPTIONS.map((et) => (
                      <option key={et.value} value={et.value}>
                        {et.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3">
                  <select
                    className="form-select form-select-sm"
                    value={carburantFilter}
                    onChange={(e) => setCarburantFilter(e.target.value)}
                  >
                    <option value="">Tous carburants</option>
                    <option value="Diesel">Diesel</option>
                    <option value="Électrique">Électrique</option>
                    <option value="Hybride">Hybride</option>
                    <option value="GNV">GNV</option>
                  </select>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success spinner-border-sm me-2" />
                <span className="text-muted small">Chargement de la flotte...</span>
              </div>
            ) : displayedCamions.length === 0 ? (
              <EmptyState
                icon={Truck}
                title="Aucun camion trouvé"
                description="Ajoutez un camion à la flotte municipale ou ajustez vos filtres."
              />
            ) : (
              <div className="table-responsive">
                <table className="table eco-table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Immatriculation & Modèle</th>
                      <th>Capacité</th>
                      <th>Kilométrage</th>
                      <th>État</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedCamions.map((c) => {
                      const etatInfo = ETAT_MAP[c.etat] || ETAT_MAP.disponible;
                      const info = c.informationsTechniques || {};
                      return (
                        <tr key={c._id}>
                          <td>
                            <div className="fw-bold text-dark">{c.immatriculation}</div>
                            <div className="text-muted small">
                              {[info.marque, info.modele, info.annee].filter(Boolean).join(' ') ||
                                'Informations non renseignées'}
                              {info.carburant ? ` • ${info.carburant}` : ''}
                            </div>
                          </td>
                          <td className="fw-semibold small">
                            {Number(c.capaciteKg).toLocaleString('fr-FR')} kg
                          </td>
                          <td className="text-muted small">
                            {Number(c.kilometrage || 0).toLocaleString('fr-FR')} km
                          </td>
                          <td>
                            <span className={`badge rounded-pill px-3 ${etatInfo.cls}`}>
                              {etatInfo.label}
                            </span>
                          </td>
                          <td className="text-end">
                            <div className="btn-group btn-group-sm">
                              <Link
                                to={`/camions/${c._id}`}
                                className="btn btn-outline-success d-inline-flex align-items-center"
                                title="Détails et historique maintenances"
                              >
                                <Eye size={14} />
                              </Link>
                              {canManage && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-outline-primary d-inline-flex align-items-center"
                                    onClick={() => handleEdit(c)}
                                    title="Modifier"
                                  >
                                    <Edit3 size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger d-inline-flex align-items-center"
                                    onClick={() => setCamionToDelete(c)}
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
        </div>
      </div>

      <ConfirmModal
        open={Boolean(camionToDelete)}
        title="Supprimer le camion"
        message={
          camionToDelete
            ? `Voulez-vous vraiment supprimer le camion ${camionToDelete.immatriculation} ? (Impossible s'il possède des tournées ou maintenances.)`
            : ''
        }
        confirmLabel="Supprimer"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setCamionToDelete(null)}
      />
    </div>
  );
}
