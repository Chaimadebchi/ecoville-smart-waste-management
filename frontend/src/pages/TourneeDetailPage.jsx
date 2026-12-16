import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Lock,
  Play,
  Route as RouteIcon,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  addTourneeCorrection,
  closeTournee,
  getTourneeById,
  startTournee,
  updateTourneeEtape,
} from '../services/tourneeService';
import TourStopsMap from '../components/TourStopsMap';
import EmptyState from '../components/EmptyState';

const TOURNEE_STATUTS = {
  planifiee: { label: 'Planifiée', cls: 'bg-info bg-opacity-10 text-info' },
  en_cours: { label: 'En cours', cls: 'bg-warning bg-opacity-10 text-warning' },
  terminee: { label: 'Terminée (Verrouillée)', cls: 'bg-success bg-opacity-10 text-success' },
  annulee: { label: 'Annulée', cls: 'bg-secondary bg-opacity-10 text-secondary' },
};

const ETAPE_STATUTS = {
  en_attente: { label: 'En attente', cls: 'bg-primary bg-opacity-10 text-primary' },
  collecte: { label: 'Collectée', cls: 'bg-success bg-opacity-10 text-success' },
  ignore: { label: 'Ignorée', cls: 'bg-warning bg-opacity-10 text-warning' },
  incident: { label: 'Incident', cls: 'bg-danger bg-opacity-10 text-danger' },
};

const fmtDateTime = (val) => {
  if (!val) return '—';
  return new Date(val).toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function TourneeDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const isManager = [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);

  const [tournee, setTournee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [etapeDrafts, setEtapeDrafts] = useState({});
  const [savingEtapeId, setSavingEtapeId] = useState(null);

  const [correctionMotif, setCorrectionMotif] = useState('');
  const [correctionCharge, setCorrectionCharge] = useState('');
  const [submittingCorrection, setSubmittingCorrection] = useState(false);

  const loadTournee = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getTourneeById(id);
      const t = res.data?.tournee || null;
      setTournee(t);
      if (t) {
        const drafts = {};
        (t.etapes || []).forEach((e) => {
          drafts[e._id] = {
            statut: e.statut || 'en_attente',
            quantiteCollecteeKg: String(e.quantiteCollecteeKg ?? 0),
            commentaire: e.commentaire || '',
          };
        });
        setEtapeDrafts(drafts);
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, showError]);

  useEffect(() => {
    loadTournee();
  }, [loadTournee]);

  const handleStart = async () => {
    setActionLoading(true);
    try {
      await startTournee(id);
      showSuccess('Tournée démarrée. Le camion est désormais en tournée.');
      await loadTournee();
    } catch (err) {
      showError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleClose = async () => {
    setActionLoading(true);
    try {
      await closeTournee(id);
      showSuccess('Tournée clôturée et verrouillée (RG04). Le camion est à nouveau disponible.');
      await loadTournee();
    } catch (err) {
      showError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveEtape = async (etapeId) => {
    const draft = etapeDrafts[etapeId];
    if (!draft) return;
    setSavingEtapeId(etapeId);
    try {
      const res = await updateTourneeEtape(id, etapeId, {
        statut: draft.statut,
        quantiteCollecteeKg: Number(draft.quantiteCollecteeKg || 0),
        commentaire: draft.commentaire,
      });
      const bacsReset = res.data?.bacsRemisAZero || 0;
      showSuccess(
        bacsReset > 0
          ? `Étape mise à jour (${bacsReset} bac(s) remis à 0% — RG05).`
          : 'Étape mise à jour avec succès.'
      );
      await loadTournee();
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingEtapeId(null);
    }
  };

  const handleCorrection = async (e) => {
    e.preventDefault();
    if (!correctionMotif.trim()) {
      showError('Le motif de correction exceptionnelle est obligatoire (RG04).');
      return;
    }
    setSubmittingCorrection(true);
    try {
      await addTourneeCorrection(id, {
        motif: correctionMotif.trim(),
        ...(correctionCharge !== '' ? { chargeCollecteeKg: Number(correctionCharge) } : {}),
      });
      showSuccess('Correction exceptionnelle enregistrée et tracée.');
      setCorrectionMotif('');
      setCorrectionCharge('');
      await loadTournee();
    } catch (err) {
      showError(err.message);
    } finally {
      setSubmittingCorrection(false);
    }
  };

  if (loading) {
    return (
      <div className="eco-card p-5 text-center">
        <div className="spinner-border text-success spinner-border-sm me-2" />
        <span className="text-muted small">Chargement de la tournée...</span>
      </div>
    );
  }

  if (!tournee) {
    return (
      <EmptyState
        icon={RouteIcon}
        title="Tournée introuvable"
        description="Cette tournée n'existe pas ou vous n'y avez pas accès."
        action={
          <Link to="/tournees" className="btn btn-eco-outline btn-sm">
            Retour aux tournées
          </Link>
        }
      />
    );
  }

  const badge = TOURNEE_STATUTS[tournee.statut] || TOURNEE_STATUTS.planifiee;
  const sortedEtapes = [...(tournee.etapes || [])].sort((a, b) => a.ordre - b.ordre);
  const pendingCount = sortedEtapes.filter((e) => e.statut === 'en_attente').length;
  const cap = tournee.camionId?.capaciteKg || 0;
  const chargeActive = tournee.chargeCollecteeKg > 0 ? tournee.chargeCollecteeKg : tournee.chargeEstimeeKg;
  const pct = cap > 0 ? Math.round((chargeActive / cap) * 100) : 0;

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <Link
          to={user?.role === ROLES.AGENT_COLLECTE ? '/mes-tournees' : '/tournees'}
          className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
        >
          <ArrowLeft size={15} />
          Retour
        </Link>

        <div className="d-flex flex-wrap gap-2">
          {isManager && tournee.statut === 'planifiee' && (
            <Link
              to={`/tournees/${tournee._id}/modifier`}
              className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
            >
              <Edit3 size={15} />
              Modifier la planification
            </Link>
          )}
          {tournee.statut === 'planifiee' && (
            <button
              type="button"
              className="btn btn-eco btn-sm d-inline-flex align-items-center gap-1"
              disabled={actionLoading}
              onClick={handleStart}
            >
              <Play size={15} />
              Démarrer la tournée
            </button>
          )}
          {tournee.statut === 'en_cours' && (
            <button
              type="button"
              className="btn btn-success btn-sm d-inline-flex align-items-center gap-1"
              disabled={actionLoading || pendingCount > 0}
              onClick={handleClose}
              title={
                pendingCount > 0
                  ? 'Traitez toutes les étapes en attente avant de clôturer'
                  : 'Clôturer la tournée'
              }
            >
              <CheckCircle2 size={15} />
              Clôturer la tournée
            </button>
          )}
        </div>
      </div>

      <div className="eco-card p-4">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
          <div>
            <div className="text-muted small">Tournée de collecte</div>
            <h2 className="h4 fw-bold mb-1">{tournee.code}</h2>
            <div className="text-muted small">
              Prévu : {fmtDateTime(tournee.heureDebutPrevue)} → {fmtDateTime(tournee.heureFinPrevue)}
            </div>
            {(tournee.heureDebutReelle || tournee.heureFinReelle) && (
              <div className="text-success small">
                Réel : {fmtDateTime(tournee.heureDebutReelle)} → {fmtDateTime(tournee.heureFinReelle)}
              </div>
            )}
          </div>
          <span className={`badge rounded-pill px-3 py-2 ${badge.cls}`}>
            {tournee.statut === 'terminee' && <Lock size={13} className="me-1" />}
            {badge.label}
          </span>
        </div>

        <div className="row g-3 pt-3 border-top small">
          <div className="col-sm-3">
            <div className="text-muted">Zone</div>
            <div className="fw-bold">
              {tournee.zoneId ? `${tournee.zoneId.code} — ${tournee.zoneId.nom}` : '—'}
            </div>
          </div>
          <div className="col-sm-3">
            <div className="text-muted">Camion</div>
            <div className="fw-bold">
              {tournee.camionId?.immatriculation || '—'} ({cap} kg)
            </div>
          </div>
          <div className="col-sm-3">
            <div className="text-muted">Agents affectés</div>
            <div className="fw-bold">
              {(tournee.agentIds || []).map((a) => `${a.prenom} ${a.nom}`).join(', ') || '—'}
            </div>
          </div>
          <div className="col-sm-3">
            <div className="text-muted">Charge (Est. / Collectée)</div>
            <div className="fw-bold">
              {tournee.chargeEstimeeKg} kg / {tournee.chargeCollecteeKg} kg ({pct}%)
            </div>
          </div>
        </div>

        {tournee.alerteDepassementCapacite && (
          <div className="alert alert-danger py-2 px-3 small mt-3 mb-0 d-flex align-items-center gap-2">
            <AlertTriangle size={16} />
            <span>
              <strong>Alerte RG03 :</strong> Dépassement de la capacité maximale du camion ({cap} kg).
            </span>
          </div>
        )}
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="eco-card p-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h3 className="h6 fw-bold mb-0">
                Étapes de collecte ({sortedEtapes.length})
              </h3>
              {tournee.statut === 'en_cours' && pendingCount > 0 && (
                <span className="badge bg-warning bg-opacity-10 text-warning">
                  {pendingCount} étape(s) restante(s)
                </span>
              )}
            </div>

            {sortedEtapes.length === 0 ? (
              <div className="text-muted small py-3 text-center">
                Aucune étape définie sur cette tournée.
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {sortedEtapes.map((etape) => {
                  const eBadge = ETAPE_STATUTS[etape.statut] || ETAPE_STATUTS.en_attente;
                  const draft = etapeDrafts[etape._id] || {};
                  const canEditStop = tournee.statut === 'en_cours';

                  return (
                    <div key={etape._id} className="p-3 border rounded-3 bg-light">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <div className="d-flex align-items-center gap-2">
                          <span className="badge rounded-pill bg-success">{etape.ordre}</span>
                          <div>
                            <div className="fw-bold text-dark small">
                              {etape.pointCollecteId?.code} — {etape.pointCollecteId?.nom}
                            </div>
                            <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                              {etape.pointCollecteId?.adresse}
                            </div>
                          </div>
                        </div>
                        <span className={`badge rounded-pill ${eBadge.cls}`}>{eBadge.label}</span>
                      </div>

                      {canEditStop ? (
                        <div className="row g-2 align-items-end mt-1">
                          <div className="col-sm-3">
                            <label className="form-label mb-1" style={{ fontSize: '0.72rem' }}>
                              Statut
                            </label>
                            <select
                              className="form-select form-select-sm"
                              value={draft.statut}
                              onChange={(e) =>
                                setEtapeDrafts((prev) => ({
                                  ...prev,
                                  [etape._id]: { ...prev[etape._id], statut: e.target.value },
                                }))
                              }
                            >
                              <option value="en_attente">En attente</option>
                              <option value="collecte">Collectée</option>
                              <option value="ignore">Ignorée</option>
                              <option value="incident">Incident</option>
                            </select>
                          </div>
                          <div className="col-sm-3">
                            <label className="form-label mb-1" style={{ fontSize: '0.72rem' }}>
                              Collecté (kg)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="any"
                              className="form-control form-control-sm"
                              value={draft.quantiteCollecteeKg}
                              onChange={(e) =>
                                setEtapeDrafts((prev) => ({
                                  ...prev,
                                  [etape._id]: {
                                    ...prev[etape._id],
                                    quantiteCollecteeKg: e.target.value,
                                  },
                                }))
                              }
                            />
                          </div>
                          <div className="col-sm-4">
                            <label className="form-label mb-1" style={{ fontSize: '0.72rem' }}>
                              Commentaire
                            </label>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Note / motif..."
                              value={draft.commentaire}
                              onChange={(e) =>
                                setEtapeDrafts((prev) => ({
                                  ...prev,
                                  [etape._id]: {
                                    ...prev[etape._id],
                                    commentaire: e.target.value,
                                  },
                                }))
                              }
                            />
                          </div>
                          <div className="col-sm-2">
                            <button
                              type="button"
                              className="btn btn-eco btn-sm w-100 d-inline-flex align-items-center justify-content-center gap-1"
                              disabled={savingEtapeId === etape._id}
                              onClick={() => handleSaveEtape(etape._id)}
                            >
                              <Save size={13} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="small text-muted d-flex flex-wrap gap-3 mt-1">
                          <span>Collecté : <strong>{etape.quantiteCollecteeKg || 0} kg</strong></span>
                          {etape.heurePassage && <span>Passage : {fmtDateTime(etape.heurePassage)}</span>}
                          {etape.commentaire && <span>Note : {etape.commentaire}</span>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-5 d-flex flex-column gap-4">
          <div className="eco-card p-3">
            <h3 className="h6 fw-bold mb-2">Carte des étapes ordonnées (GIS)</h3>
            <TourStopsMap etapes={sortedEtapes} />
          </div>

          {tournee.statut === 'terminee' && (
            <div className="eco-card p-4">
              <h3 className="h6 fw-bold mb-2 d-flex align-items-center gap-2">
                <ShieldAlert size={16} className="text-warning" />
                Correction exceptionnelle tracée (RG04)
              </h3>
              <p className="text-muted small">
                Cette tournée est verrouillée. Toute correction ultérieure est réservée au superviseur/administrateur avec motif obligatoire.
              </p>

              {isManager && (
                <form onSubmit={handleCorrection} className="mb-3">
                  <div className="mb-2">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Motif obligatoire de la correction..."
                      value={correctionMotif}
                      onChange={(e) => setCorrectionMotif(e.target.value)}
                      required
                    />
                  </div>
                  <div className="input-group input-group-sm">
                    <input
                      type="number"
                      min={0}
                      className="form-control"
                      placeholder="Charge collectée corrigée (kg, optionnel)"
                      value={correctionCharge}
                      onChange={(e) => setCorrectionCharge(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="btn btn-warning"
                      disabled={submittingCorrection}
                    >
                      Enregistrer
                    </button>
                  </div>
                </form>
              )}

              {(tournee.correctionsExceptionnelles || []).length > 0 && (
                <div className="border-top pt-2">
                  <div className="small fw-semibold mb-1">Historique des corrections :</div>
                  {tournee.correctionsExceptionnelles.map((c) => (
                    <div key={c._id} className="small text-muted mb-1">
                      • {fmtDateTime(c.date)} — {c.motif}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
