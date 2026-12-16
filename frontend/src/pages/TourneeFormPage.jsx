import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Plus,
  Trash2,
} from 'lucide-react';
import { ROLES } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getZones } from '../services/zoneService';
import { getPointsCollecte } from '../services/pointCollecteService';
import { getBacs } from '../services/bacService';
import { getCamions } from '../services/camionService';
import { getUsers } from '../services/userService';
import { createTournee, getTourneeById, updateTournee } from '../services/tourneeService';

const toLocalDateStr = (val) => {
  if (!val) return new Date().toISOString().slice(0, 10);
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

const toLocalTimeStr = (val, fallback) => {
  if (!val) return fallback;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return fallback;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

export default function TourneeFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();

  const [zones, setZones] = useState([]);
  const [points, setPoints] = useState([]);
  const [bacs, setBacs] = useState([]);
  const [camions, setCamions] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [code, setCode] = useState('');
  const [datePlanifiee, setDatePlanifiee] = useState(toLocalDateStr());
  const [periode, setPeriode] = useState('matin');
  const [heureDebut, setHeureDebut] = useState('08:00');
  const [heureFin, setHeureFin] = useState('12:00');
  const [zoneId, setZoneId] = useState('');
  const [camionId, setCamionId] = useState('');
  const [agentIds, setAgentIds] = useState([]);
  const [etapes, setEtapes] = useState([]);
  const [selectedPointToAdd, setSelectedPointToAdd] = useState('');
  const [chargeEstimeeKg, setChargeEstimeeKg] = useState('');
  const [manualChargeTouched, setManualChargeTouched] = useState(false);

  const loadRefs = useCallback(async () => {
    setLoading(true);
    try {
      const requests = [
        getZones({ limit: 100 }),
        getPointsCollecte({ limit: 100 }),
        getBacs({ limit: 100 }),
        getCamions({ limit: 100 }),
        getUsers({ role: ROLES.AGENT_COLLECTE, statut: 'ACTIF', limit: 100 }),
      ];
      if (isEdit) {
        requests.push(getTourneeById(id));
      }

      const [zRes, pRes, bRes, cRes, aRes, tRes] = await Promise.all(requests);
      setZones((zRes.data?.zones || []).filter((z) => z.actif));
      setPoints(pRes.data?.points || []);
      setBacs(bRes.data?.bacs || []);
      setCamions(cRes.data?.camions || []);
      setAgents(aRes.data?.users || []);

      if (tRes?.data?.tournee) {
        const t = tRes.data.tournee;
        setCode(t.code || '');
        setDatePlanifiee(toLocalDateStr(t.datePlanifiee));
        setPeriode(t.periode || 'matin');
        setHeureDebut(toLocalTimeStr(t.heureDebutPrevue, '08:00'));
        setHeureFin(toLocalTimeStr(t.heureFinPrevue, '12:00'));
        setZoneId(t.zoneId?._id || t.zoneId || '');
        setCamionId(t.camionId?._id || t.camionId || '');
        setAgentIds((t.agentIds || []).map((a) => a._id || a));
        setChargeEstimeeKg(String(t.chargeEstimeeKg ?? 0));
        setManualChargeTouched(true);
        setEtapes(
          (t.etapes || [])
            .sort((a, b) => a.ordre - b.ordre)
            .map((e) => ({
              pointCollecteId: e.pointCollecteId?._id || e.pointCollecteId,
              commentaire: e.commentaire || '',
            }))
        );
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, isEdit, showError]);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  const pointsById = useMemo(
    () => Object.fromEntries(points.map((p) => [p._id, p])),
    [points]
  );

  const availablePointsForZone = useMemo(() => {
    const selectedSet = new Set(etapes.map((e) => e.pointCollecteId));
    return points.filter((pt) => {
      if (selectedSet.has(pt._id)) return false;
      if (!zoneId) return true;
      return (pt.zoneId?._id || pt.zoneId) === zoneId;
    });
  }, [points, zoneId, etapes]);

  // RG03 : Estimation basée sur les bacs existants des étapes sélectionnées (densité approx. 0.25 kg/L)
  const autoEstimatedKg = useMemo(() => {
    const stopPointIds = new Set(etapes.map((e) => e.pointCollecteId));
    let total = 0;
    bacs.forEach((bac) => {
      const ptId = bac.pointCollecteId?._id || bac.pointCollecteId;
      if (!stopPointIds.has(ptId)) return;
      if (bac.etat !== 'operationnel' || !bac.disponible) return;
      const cap = Number(bac.capaciteLitres || 0);
      const niv = Number(bac.niveauRemplissage || 0);
      total += cap * (niv / 100) * 0.25;
    });
    return Math.round(total);
  }, [bacs, etapes]);

  useEffect(() => {
    if (!manualChargeTouched) {
      setChargeEstimeeKg(String(autoEstimatedKg));
    }
  }, [autoEstimatedKg, manualChargeTouched]);

  const selectedCamion = useMemo(
    () => camions.find((c) => c._id === camionId) || null,
    [camions, camionId]
  );

  const effectiveCharge = Number(chargeEstimeeKg || 0);
  const capacityPct =
    selectedCamion && selectedCamion.capaciteKg > 0
      ? Math.round((effectiveCharge / selectedCamion.capaciteKg) * 100)
      : 0;
  const isOverCapacity = selectedCamion && effectiveCharge > selectedCamion.capaciteKg;

  const toggleAgent = (aId) => {
    setAgentIds((prev) =>
      prev.includes(aId) ? prev.filter((item) => item !== aId) : [...prev, aId]
    );
  };

  const handleAddStop = () => {
    if (!selectedPointToAdd) return;
    if (etapes.some((e) => e.pointCollecteId === selectedPointToAdd)) {
      showError('Ce point de collecte est déjà présent dans la tournée.');
      return;
    }
    setEtapes((prev) => [...prev, { pointCollecteId: selectedPointToAdd, commentaire: '' }]);
    setSelectedPointToAdd('');
  };

  const moveStop = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= etapes.length) return;
    setEtapes((prev) => {
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const removeStop = (index) => {
    setEtapes((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!code.trim() || !datePlanifiee || !zoneId || !camionId) {
      showError('Veuillez remplir les champs obligatoires (code, date, zone, camion).');
      return;
    }
    if (agentIds.length === 0) {
      showError('Veuillez affecter au moins un agent de collecte.');
      return;
    }

    const heureDebutPrevue = new Date(`${datePlanifiee}T${heureDebut}:00`);
    const heureFinPrevue = new Date(`${datePlanifiee}T${heureFin}:00`);
    if (Number.isNaN(heureDebutPrevue.getTime()) || Number.isNaN(heureFinPrevue.getTime()) || heureFinPrevue <= heureDebutPrevue) {
      showError("L'heure de fin prévue doit être strictement postérieure à l'heure de début.");
      return;
    }

    setSubmitting(true);
    const payload = {
      code: code.trim().toUpperCase(),
      datePlanifiee,
      periode,
      heureDebutPrevue: heureDebutPrevue.toISOString(),
      heureFinPrevue: heureFinPrevue.toISOString(),
      zoneId,
      camionId,
      agentIds,
      chargeEstimeeKg: Number(chargeEstimeeKg || 0),
      etapes: etapes.map((stop, idx) => ({
        ordre: idx + 1,
        pointCollecteId: stop.pointCollecteId,
        commentaire: stop.commentaire || '',
      })),
    };

    try {
      if (isEdit) {
        await updateTournee(id, payload);
        showSuccess('Tournée mise à jour avec succès.');
        navigate(`/tournees/${id}`);
      } else {
        const res = await createTournee(payload);
        showSuccess('Tournée planifiée avec succès.');
        navigate(`/tournees/${res.data?.tournee?._id || ''}`);
      }
    } catch (err) {
      showError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="eco-card p-5 text-center">
        <div className="spinner-border text-success spinner-border-sm me-2" />
        <span className="text-muted small">Chargement des ressources...</span>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex align-items-center justify-content-between">
        <Link to="/tournees" className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1">
          <ArrowLeft size={15} />
          Retour aux tournées
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="row g-4">
        <div className="col-lg-7 d-flex flex-column gap-4">
          <div className="eco-card p-4">
            <h2 className="h6 fw-bold mb-3">
              {isEdit ? 'Modifier la tournée planifiée' : 'Planifier une nouvelle tournée'}
            </h2>

            <div className="row g-3 mb-3">
              <div className="col-sm-4">
                <label htmlFor="tCode" className="form-label small fw-semibold">
                  Code tournée *
                </label>
                <input
                  id="tCode"
                  type="text"
                  className="form-control"
                  placeholder="TRN-TUN-001"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                />
              </div>
              <div className="col-sm-4">
                <label htmlFor="tDate" className="form-label small fw-semibold">
                  Date planifiée *
                </label>
                <input
                  id="tDate"
                  type="date"
                  className="form-control"
                  value={datePlanifiee}
                  onChange={(e) => setDatePlanifiee(e.target.value)}
                  required
                />
              </div>
              <div className="col-sm-4">
                <label htmlFor="tPeriode" className="form-label small fw-semibold">
                  Période *
                </label>
                <select
                  id="tPeriode"
                  className="form-select"
                  value={periode}
                  onChange={(e) => setPeriode(e.target.value)}
                >
                  <option value="matin">Matin</option>
                  <option value="apres_midi">Après-midi</option>
                  <option value="nuit">Nuit</option>
                </select>
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-sm-6">
                <label htmlFor="tDebut" className="form-label small fw-semibold">
                  Heure début prévue *
                </label>
                <input
                  id="tDebut"
                  type="time"
                  className="form-control"
                  value={heureDebut}
                  onChange={(e) => setHeureDebut(e.target.value)}
                  required
                />
              </div>
              <div className="col-sm-6">
                <label htmlFor="tFin" className="form-label small fw-semibold">
                  Heure fin prévue *
                </label>
                <input
                  id="tFin"
                  type="time"
                  className="form-control"
                  value={heureFin}
                  onChange={(e) => setHeureFin(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-sm-6">
                <label htmlFor="tZone" className="form-label small fw-semibold">
                  Zone municipale active *
                </label>
                <select
                  id="tZone"
                  className="form-select"
                  value={zoneId}
                  onChange={(e) => setZoneId(e.target.value)}
                  required
                >
                  <option value="">Sélectionner une zone...</option>
                  {zones.map((z) => (
                    <option key={z._id} value={z._id}>
                      {z.code} — {z.nom}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-sm-6">
                <label htmlFor="tCamion" className="form-label small fw-semibold">
                  Camion affecté (RG01 / RG02) *
                </label>
                <select
                  id="tCamion"
                  className="form-select"
                  value={camionId}
                  onChange={(e) => setCamionId(e.target.value)}
                  required
                >
                  <option value="">Sélectionner un camion...</option>
                  {camions.map((c) => {
                    const blocked = c.etat === 'en_maintenance' || c.etat === 'hors_service';
                    return (
                      <option key={c._id} value={c._id} disabled={blocked}>
                        {c.immatriculation} — {c.capaciteKg} kg ({c.etat})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label small fw-semibold">
                Agents de collecte affectés (RG01) *
              </label>
              {agents.length === 0 ? (
                <div className="alert alert-warning small py-2 mb-0">
                  Aucun compte actif avec le rôle <code>AGENT_COLLECTE</code> n’est disponible.
                </div>
              ) : (
                <div className="d-flex flex-wrap gap-2">
                  {agents.map((ag) => {
                    const agId = ag.id || ag._id;
                    const checked = agentIds.includes(agId);
                    return (
                      <button
                        key={agId}
                        type="button"
                        onClick={() => toggleAgent(agId)}
                        className={`btn btn-sm ${
                          checked ? 'btn-eco' : 'btn-outline-secondary'
                        }`}
                      >
                        {ag.prenom} {ag.nom}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-3 border-top">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <label htmlFor="tCharge" className="form-label small fw-semibold mb-0">
                  Charge estimée (kg) — suivi capacité RG03
                </label>
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-success"
                  onClick={() => {
                    setManualChargeTouched(false);
                    setChargeEstimeeKg(String(autoEstimatedKg));
                  }}
                >
                  Recalculer depuis les bacs ({autoEstimatedKg} kg)
                </button>
              </div>
              <input
                id="tCharge"
                type="number"
                min={0}
                step={1}
                className="form-control mb-2"
                value={chargeEstimeeKg}
                onChange={(e) => {
                  setManualChargeTouched(true);
                  setChargeEstimeeKg(e.target.value);
                }}
              />

              {selectedCamion && (
                <div>
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="text-muted">
                      Utilisation capacité ({selectedCamion.immatriculation})
                    </span>
                    <span className={isOverCapacity ? 'text-danger fw-bold' : 'fw-semibold'}>
                      {effectiveCharge} / {selectedCamion.capaciteKg} kg ({capacityPct}%)
                    </span>
                  </div>
                  <div className="progress" style={{ height: 8 }}>
                    <div
                      className={`progress-bar ${
                        isOverCapacity
                          ? 'bg-danger'
                          : capacityPct >= 80
                            ? 'bg-warning'
                            : 'bg-success'
                      }`}
                      style={{ width: `${Math.min(100, capacityPct)}%` }}
                    />
                  </div>
                  {isOverCapacity && (
                    <div className="alert alert-danger py-2 px-3 small mt-2 mb-0 d-flex align-items-center gap-2">
                      <AlertTriangle size={16} />
                      <span>
                        Alerte RG03 : la charge estimée dépasse la capacité du camion ({selectedCamion.capaciteKg} kg).
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-5 d-flex flex-column gap-4">
          <div className="eco-card p-4">
            <h2 className="h6 fw-bold mb-3">Étapes ordonnées de collecte (BF14)</h2>

            <div className="input-group input-group-sm mb-3">
              <select
                className="form-select"
                value={selectedPointToAdd}
                onChange={(e) => setSelectedPointToAdd(e.target.value)}
              >
                <option value="">Ajouter un point de collecte...</option>
                {availablePointsForZone.map((pt) => (
                  <option key={pt._id} value={pt._id}>
                    {pt.code} — {pt.nom}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-eco"
                onClick={handleAddStop}
                disabled={!selectedPointToAdd}
              >
                <Plus size={15} />
              </button>
            </div>

            {etapes.length === 0 ? (
              <div className="text-muted small text-center py-4 border rounded-3 bg-light">
                Aucune étape ajoutée. Sélectionnez les points dans l’ordre de passage souhaité.
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {etapes.map((stop, idx) => {
                  const pt = pointsById[stop.pointCollecteId];
                  return (
                    <div
                      key={stop.pointCollecteId}
                      className="p-2 border rounded-3 bg-light d-flex align-items-center justify-content-between gap-2"
                    >
                      <div className="d-flex align-items-center gap-2 min-w-0">
                        <span className="badge rounded-pill bg-success">{idx + 1}</span>
                        <div className="small text-truncate">
                          <div className="fw-semibold text-dark text-truncate">
                            {pt ? `${pt.code} — ${pt.nom}` : stop.pointCollecteId}
                          </div>
                          {pt?.adresse && (
                            <div className="text-muted text-truncate">{pt.adresse}</div>
                          )}
                        </div>
                      </div>
                      <div className="btn-group btn-group-sm">
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          disabled={idx === 0}
                          onClick={() => moveStop(idx, -1)}
                          title="Monter"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          disabled={idx === etapes.length - 1}
                          onClick={() => moveStop(idx, 1)}
                          title="Descendre"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-danger"
                          onClick={() => removeStop(idx)}
                          title="Retirer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="d-flex gap-2 mt-4">
              <button type="submit" className="btn btn-eco flex-grow-1" disabled={submitting}>
                {submitting
                  ? 'Enregistrement...'
                  : isEdit
                    ? 'Enregistrer les modifications'
                    : 'Créer la tournée'}
              </button>
              <Link to="/tournees" className="btn btn-outline-secondary">
                Annuler
              </Link>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
