import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  Clock,
  ImagePlus,
  MessageSquareWarning,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getZones } from '../services/zoneService';
import { getPointsCollecte } from '../services/pointCollecteService';
import { getUsers } from '../services/userService';
import {
  createReclamation,
  getReclamations,
  updateReclamationWorkflow,
} from '../services/reclamationService';
import ReclamationPhotoGallery from '../components/ReclamationPhotoGallery';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import LoadingSkeleton from '../components/LoadingSkeleton';

const MAX_PHOTOS = 3;
const MAX_PHOTO_MB = 5;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const CATEGORIES = [
  { value: 'debordement', label: 'Débordement' },
  { value: 'collecte_manquee', label: 'Collecte manquée' },
  { value: 'bac_endommage', label: 'Bac endommagé' },
  { value: 'nuisance', label: 'Nuisance / Odeur' },
  { value: 'autre', label: 'Autre' },
];

const STATUT_BADGES = {
  deposee: { label: 'Déposée', cls: 'bg-info bg-opacity-10 text-info' },
  en_cours: { label: 'En cours', cls: 'bg-warning bg-opacity-10 text-warning' },
  resolue: { label: 'Résolue', cls: 'bg-success bg-opacity-10 text-success' },
  rejetee: { label: 'Rejetée', cls: 'bg-danger bg-opacity-10 text-danger' },
  cloturee: { label: 'Clôturée', cls: 'bg-secondary bg-opacity-10 text-secondary' },
};

const ALLOWED_TRANSITIONS = {
  deposee: ['en_cours', 'rejetee'],
  en_cours: ['resolue', 'rejetee'],
  resolue: ['cloturee', 'en_cours'],
  rejetee: ['cloturee'],
  cloturee: [],
};

export default function ReclamationsPage() {
  const [searchParams] = useSearchParams();
  const objetInputRef = useRef(null);
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const isManager = [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);
  const canCreate = [ROLES.CITOYEN, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);

  const [reclamations, setReclamations] = useState([]);
  const [zones, setZones] = useState([]);
  const [points, setPoints] = useState([]);
  const [agents, setAgents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statutFilter, setStatutFilter] = useState('');
  const [page, setPage] = useState(1);

  const [form, setForm] = useState({
    objet: '',
    categorie: 'debordement',
    zoneId: '',
    pointCollecteId: '',
    description: '',
  });
  const [selectedPhotos, setSelectedPhotos] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (searchParams.get('nouvelle') === '1' && objetInputRef.current) {
      objetInputRef.current.focus();
    }
  }, [searchParams]);

  const handlePhotoFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const next = [...selectedPhotos];
    for (const file of incoming) {
      if (next.length >= MAX_PHOTOS) {
        showError(`Maximum ${MAX_PHOTOS} photos autorisées par réclamation.`);
        break;
      }
      if (!ALLOWED_TYPES.includes(file.type)) {
        showError(`Format non accepté (${file.name}). Utilisez JPEG, PNG ou WebP.`);
        continue;
      }
      if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
        showError(`Image trop lourde (${file.name}). Maximum ${MAX_PHOTO_MB} Mo.`);
        continue;
      }
      next.push({ file, previewUrl: URL.createObjectURL(file) });
    }
    setSelectedPhotos(next);
  };

  const removeSelectedPhoto = (index) => {
    setSelectedPhotos((prev) => {
      const target = prev[index];
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const [selected, setSelected] = useState(null);
  const [wfStatut, setWfStatut] = useState('');
  const [wfPriorite, setWfPriorite] = useState('normale');
  const [wfAgentId, setWfAgentId] = useState('');
  const [wfCommentaire, setWfCommentaire] = useState('');
  const [updatingWf, setUpdatingWf] = useState(false);

  const loadRefs = useCallback(async () => {
    try {
      const reqs = [getZones({ limit: 100 }), getPointsCollecte({ limit: 100 })];
      if (isManager) {
        reqs.push(getUsers({ role: ROLES.AGENT_COLLECTE, statut: 'ACTIF', limit: 100 }));
      }
      const [zRes, pRes, aRes] = await Promise.all(reqs);
      setZones(zRes.data?.zones || []);
      setPoints(pRes.data?.points || []);
      if (aRes) setAgents(aRes.data?.users || []);
    } catch {
      // ignore
    }
  }, [isManager]);

  const loadReclamations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getReclamations({
        search,
        statut: statutFilter,
        page,
        limit: 10,
      });
      const list = res.data?.reclamations || [];
      setReclamations(list);
      if (res.pagination) setPagination(res.pagination);
      if (selected) {
        const refreshed = list.find((r) => r._id === selected._id);
        if (refreshed) setSelected(refreshed);
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, statutFilter, page, showError]);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadReclamations();
  }, [loadReclamations]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (form.objet.trim().length < 3 || form.description.trim().length < 5) {
      showError("Veuillez renseigner un objet (≥ 3 car.) et une description (≥ 5 car.).");
      return;
    }
    setSubmitting(true);
    try {
      await createReclamation(
        {
          objet: form.objet.trim(),
          categorie: form.categorie,
          ...(form.zoneId ? { zoneId: form.zoneId } : {}),
          ...(form.pointCollecteId ? { pointCollecteId: form.pointCollecteId } : {}),
          description: form.description.trim(),
        },
        selectedPhotos.map((item) => item.file)
      );
      showSuccess('Réclamation déposée avec succès. Le service municipal a été notifié.');
      selectedPhotos.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      setSelectedPhotos([]);
      setForm({
        objet: '',
        categorie: 'debordement',
        zoneId: '',
        pointCollecteId: '',
        description: '',
      });
      await loadReclamations();
    } catch (err) {
      showError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openDetails = (rec) => {
    setSelected(rec);
    setWfStatut(rec.statut);
    setWfPriorite(rec.priorite || 'normale');
    setWfAgentId(rec.agentId?._id || rec.agentId || '');
    setWfCommentaire('');
  };

  const handleUpdateWorkflow = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setUpdatingWf(true);
    try {
      const res = await updateReclamationWorkflow(selected._id, {
        statut: wfStatut,
        priorite: wfPriorite,
        ...(wfAgentId ? { agentId: wfAgentId } : {}),
        commentaire: wfCommentaire,
      });
      showSuccess('Réclamation mise à jour (RG06) et notification envoyée.');
      setSelected(res.data?.reclamation || selected);
      setWfCommentaire('');
      await loadReclamations();
    } catch (err) {
      showError(err.message);
    } finally {
      setUpdatingWf(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-4">
        {canCreate && (
          <div className="col-lg-4">
            <div className="eco-card p-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <div
                  className="rounded-3 d-flex align-items-center justify-content-center"
                  style={{ width: 34, height: 34, backgroundColor: '#f0fdf4', color: '#16a34a' }}
                >
                  <Plus size={16} />
                </div>
                <h2 className="h6 fw-bold mb-0">Déposer une réclamation</h2>
              </div>

              <form onSubmit={handleCreate}>
                <div className="mb-3">
                  <label htmlFor="recObj" className="form-label small fw-semibold">
                    Objet *
                  </label>
                  <input
                    ref={objetInputRef}
                    id="recObj"
                    type="text"
                    className="form-control"
                    placeholder="Ex. Bac plein Place Barcelone"
                    value={form.objet}
                    onChange={(e) => setForm((p) => ({ ...p, objet: e.target.value }))}
                    minLength={3}
                    maxLength={150}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="recCat" className="form-label small fw-semibold">
                    Catégorie
                  </label>
                  <select
                    id="recCat"
                    className="form-select"
                    value={form.categorie}
                    onChange={(e) => setForm((p) => ({ ...p, categorie: e.target.value }))}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mb-3">
                  <label htmlFor="recPt" className="form-label small fw-semibold">
                    Point de collecte (optionnel)
                  </label>
                  <select
                    id="recPt"
                    className="form-select"
                    value={form.pointCollecteId}
                    onChange={(e) => setForm((p) => ({ ...p, pointCollecteId: e.target.value }))}
                  >
                    <option value="">Sélectionner un point...</option>
                    {points.map((pt) => (
                      <option key={pt._id} value={pt._id}>
                        {pt.code} — {pt.nom}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mb-3">
                  <label htmlFor="recZone" className="form-label small fw-semibold">
                    Zone (optionnel)
                  </label>
                  <select
                    id="recZone"
                    className="form-select"
                    value={form.zoneId}
                    onChange={(e) => setForm((p) => ({ ...p, zoneId: e.target.value }))}
                  >
                    <option value="">Sélectionner une zone...</option>
                    {zones.map((z) => (
                      <option key={z._id} value={z._id}>
                        {z.code} — {z.nom}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mb-3">
                  <label htmlFor="recDesc" className="form-label small fw-semibold">
                    Description *
                  </label>
                  <textarea
                    id="recDesc"
                    className="form-control"
                    rows={3}
                    placeholder="Décrivez précisément le problème constaté..."
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    minLength={5}
                    required
                  />
                </div>

                <div className="mb-4">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="form-label small fw-semibold mb-0">
                      Photos (optionnel, max {MAX_PHOTOS})
                    </span>
                    <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                      JPEG/PNG/WebP • {MAX_PHOTO_MB} Mo max
                    </span>
                  </div>
                  <div className="d-flex gap-2 mb-2">
                    <label className="btn btn-outline-success btn-sm flex-grow-1 d-inline-flex align-items-center justify-content-center gap-1 mb-0">
                      <Camera size={14} />
                      <span>Prendre une photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="d-none"
                        disabled={selectedPhotos.length >= MAX_PHOTOS}
                        onChange={(e) => {
                          handlePhotoFiles(e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <label className="btn btn-outline-secondary btn-sm flex-grow-1 d-inline-flex align-items-center justify-content-center gap-1 mb-0">
                      <ImagePlus size={14} />
                      <span>Galerie</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="d-none"
                        disabled={selectedPhotos.length >= MAX_PHOTOS}
                        onChange={(e) => {
                          handlePhotoFiles(e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {selectedPhotos.length > 0 && (
                    <div className="d-flex flex-wrap gap-2">
                      {selectedPhotos.map((item, idx) => (
                        <div
                          key={item.previewUrl}
                          className="position-relative border rounded-3 overflow-hidden"
                          style={{ width: 72, height: 72 }}
                        >
                          <img
                            src={item.previewUrl}
                            alt={`Aperçu ${idx + 1}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                          <button
                            type="button"
                            className="btn btn-danger btn-sm p-0 position-absolute top-0 end-0 d-flex align-items-center justify-content-center"
                            style={{ width: 20, height: 20, borderRadius: '0 0 0 6px' }}
                            onClick={() => removeSelectedPhoto(idx)}
                            aria-label="Retirer cette photo"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button type="submit" className="btn btn-eco w-100" disabled={submitting}>
                  {submitting ? 'Envoi...' : 'Soumettre la réclamation'}
                </button>
              </form>
            </div>
          </div>
        )}

        <div className={canCreate ? 'col-lg-8' : 'col-12'}>
          <div className="eco-card overflow-hidden">
            <div className="p-3 bg-white border-bottom">
              <div className="row g-2">
                <div className="col-md-7">
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <Search size={15} />
                    </span>
                    <input
                      type="search"
                      className="form-control border-start-0"
                      placeholder="Rechercher référence, objet..."
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                    />
                  </div>
                </div>
                <div className="col-md-5">
                  <select
                    className="form-select form-select-sm"
                    value={statutFilter}
                    onChange={(e) => {
                      setStatutFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Tous statuts</option>
                    {Object.entries(STATUT_BADGES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {loading ? (
              <LoadingSkeleton rows={4} />
            ) : reclamations.length === 0 ? (
              <EmptyState
                icon={MessageSquareWarning}
                title="Aucune réclamation"
                description="Aucune réclamation enregistrée pour ces critères."
              />
            ) : (
              <div className="table-responsive">
                <table className="table eco-table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Référence & Objet</th>
                      <th>Localisation</th>
                      <th>Priorité</th>
                      <th>Statut</th>
                      <th className="text-end">Suivi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reclamations.map((rec) => {
                      const st = STATUT_BADGES[rec.statut] || STATUT_BADGES.deposee;
                      return (
                        <tr key={rec._id}>
                          <td className="small">
                            <div className="fw-bold text-dark">{rec.reference}</div>
                            <div>{rec.objet}</div>
                          </td>
                          <td className="small text-muted">
                            {rec.pointCollecteId?.nom || rec.zoneId?.nom || '—'}
                          </td>
                          <td className="small text-capitalize">{rec.priorite}</td>
                          <td>
                            <span className={`badge rounded-pill px-2 ${st.cls}`}>{st.label}</span>
                          </td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-outline-success btn-sm"
                              onClick={() => openDetails(rec)}
                            >
                              {isManager ? 'Traiter' : 'Suivre'}
                            </button>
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

          {selected && (
            <div className="eco-card p-4 mt-4">
              <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                <div>
                  <div className="text-muted small">{selected.reference}</div>
                  <h3 className="h6 fw-bold mb-1">{selected.objet}</h3>
                  <p className="small text-muted mb-0">{selected.description}</p>
                </div>
                <span
                  className={`badge rounded-pill px-3 py-2 ${
                    (STATUT_BADGES[selected.statut] || STATUT_BADGES.deposee).cls
                  }`}
                >
                  {(STATUT_BADGES[selected.statut] || STATUT_BADGES.deposee).label}
                </span>
              </div>

              <ReclamationPhotoGallery
                reclamationId={selected._id}
                photos={selected.photos}
              />

              {isManager && selected.statut !== 'cloturee' && (
                <form onSubmit={handleUpdateWorkflow} className="p-3 rounded-3 bg-light border mb-3">
                  <div className="small fw-bold mb-2">Traitement Superviseur (RG06)</div>
                  <div className="row g-2 mb-2">
                    <div className="col-sm-4">
                      <label className="form-label mb-1" style={{ fontSize: '0.72rem' }}>
                        Prochain statut
                      </label>
                      <select
                        className="form-select form-select-sm"
                        value={wfStatut}
                        onChange={(e) => setWfStatut(e.target.value)}
                      >
                        <option value={selected.statut}>
                          Conserver ({STATUT_BADGES[selected.statut]?.label})
                        </option>
                        {(ALLOWED_TRANSITIONS[selected.statut] || []).map((next) => (
                          <option key={next} value={next}>
                            → {STATUT_BADGES[next]?.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-sm-4">
                      <label className="form-label mb-1" style={{ fontSize: '0.72rem' }}>
                        Priorité
                      </label>
                      <select
                        className="form-select form-select-sm"
                        value={wfPriorite}
                        onChange={(e) => setWfPriorite(e.target.value)}
                      >
                        <option value="basse">Basse</option>
                        <option value="normale">Normale</option>
                        <option value="haute">Haute</option>
                        <option value="urgente">Urgente</option>
                      </select>
                    </div>
                    <div className="col-sm-4">
                      <label className="form-label mb-1" style={{ fontSize: '0.72rem' }}>
                        Agent assigné
                      </label>
                      <select
                        className="form-select form-select-sm"
                        value={wfAgentId}
                        onChange={(e) => setWfAgentId(e.target.value)}
                      >
                        <option value="">Non assigné</option>
                        {agents.map((a) => (
                          <option key={a.id || a._id} value={a.id || a._id}>
                            {a.prenom} {a.nom}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="input-group input-group-sm">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Commentaire de suivi..."
                      value={wfCommentaire}
                      onChange={(e) => setWfCommentaire(e.target.value)}
                    />
                    <button type="submit" className="btn btn-eco" disabled={updatingWf}>
                      <CheckCircle2 size={14} className="me-1" />
                      Valider
                    </button>
                  </div>
                </form>
              )}

              <div>
                <div className="small fw-bold mb-2 d-flex align-items-center gap-1">
                  <Clock size={14} className="text-success" />
                  Historique des statuts (RG06 / RG09)
                </div>
                <div className="d-flex flex-column gap-2">
                  {(selected.historique || []).map((h, i) => (
                    <div key={h._id || i} className="small p-2 rounded bg-light border-start border-3 border-success">
                      <div className="d-flex justify-content-between">
                        <strong>
                          {h.ancienStatut ? `${h.ancienStatut} → ${h.nouveauStatut}` : h.nouveauStatut}
                        </strong>
                        <span className="text-muted">
                          {new Date(h.date).toLocaleString('fr-FR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      {h.commentaire && <div className="text-muted">{h.commentaire}</div>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
