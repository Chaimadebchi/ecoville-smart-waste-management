import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { createTournee } from '../services/tourneeService';

const ZONE_PALETTE = [
  { bg: '#e8f5ee', border: '#16a34a', text: '#14532d', dot: '#16a34a' },
  { bg: '#e8f1fb', border: '#3b82f6', text: '#1e3a8a', dot: '#3b82f6' },
  { bg: '#fef3e2', border: '#d97706', text: '#78350f', dot: '#d97706' },
  { bg: '#f1e8fb', border: '#8b5cf6', text: '#4c1d95', dot: '#8b5cf6' },
];

const HOURS = Array.from({ length: 12 }, (_, i) => i + 7); // 07:00 -> 18:00
const DAY_NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

const getMondayOfWeek = (date) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getIsoWeekNumber = (date) => {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  return Math.ceil(((tmp - yearStart) / 86400000 + 1) / 7);
};

const formatDateKey = (date) => {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatTime = (date) =>
  new Date(date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

export default function TourneesCalendarView({
  tournees = [],
  zones = [],
  points = [],
  camions = [],
  agents = [],
  onCreated,
}) {
  const { showSuccess, showError } = useToast();

  const [weekStart, setWeekStart] = useState(() => getMondayOfWeek(new Date()));

  const activeZones = useMemo(() => zones.filter((z) => z.actif), [zones]);
  const availableCamions = useMemo(
    () => camions.filter((c) => c.etat !== 'en_maintenance' && c.etat !== 'hors_service'),
    [camions]
  );

  // Quick planner form state
  const [zoneId, setZoneId] = useState(() => activeZones[0]?._id || '');
  const [datePlanifiee, setDatePlanifiee] = useState(() => formatDateKey(new Date()));
  const [slot, setSlot] = useState('08:00-12:00');
  const [camionId, setCamionId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [stopIds, setStopIds] = useState([]);
  const [pointToAdd, setPointToAdd] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectiveZoneId = zoneId || activeZones[0]?._id || '';

  const pointsForZone = useMemo(() => {
    const selectedSet = new Set(stopIds);
    return points.filter((pt) => {
      if (selectedSet.has(pt._id)) return false;
      if (!effectiveZoneId) return true;
      return (pt.zoneId?._id || pt.zoneId) === effectiveZoneId;
    });
  }, [points, effectiveZoneId, stopIds]);

  const pointsMap = useMemo(
    () => Object.fromEntries(points.map((p) => [p._id, p])),
    [points]
  );

  const zoneColorMap = useMemo(() => {
    const map = {};
    zones.forEach((z, idx) => {
      map[z._id] = ZONE_PALETTE[idx % ZONE_PALETTE.length];
    });
    return map;
  }, [zones]);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return {
        date: d,
        key: formatDateKey(d),
        dayName: DAY_NAMES[i],
        dayNum: d.getDate(),
        isToday: formatDateKey(d) === formatDateKey(new Date()),
      };
    });
  }, [weekStart]);

  const weekEnd = weekDays[6].date;
  const weekRangeLabel = `${weekStart.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
  })} – ${weekEnd.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}`;

  const weekTournees = useMemo(() => {
    const dayKeys = new Set(weekDays.map((d) => d.key));
    return tournees.filter((t) => {
      if (t.statut === 'annulee') return false;
      const key = formatDateKey(t.heureDebutPrevue || t.datePlanifiee);
      return dayKeys.has(key);
    });
  }, [tournees, weekDays]);

  const totalWeekStops = useMemo(
    () => weekTournees.reduce((sum, t) => sum + (t.etapes?.length || 0), 0),
    [weekTournees]
  );

  const shiftWeek = (deltaDays) => {
    setWeekStart((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + deltaDays);
      return next;
    });
  };

  const handleAddStop = () => {
    if (!pointToAdd || stopIds.includes(pointToAdd)) return;
    setStopIds((prev) => [...prev, pointToAdd]);
    setPointToAdd('');
  };

  const handleQuickPlan = async (e) => {
    e.preventDefault();
    const targetZone = effectiveZoneId;
    const targetCamion = camionId || availableCamions[0]?._id;
    const targetAgent = agentId || agents[0]?.id || agents[0]?._id;

    if (!targetZone || !datePlanifiee || !targetCamion || !targetAgent) {
      showError('Sélectionnez une zone, une date, un camion disponible et un agent.');
      return;
    }

    const [startStr, endStr] = slot.split('-');
    const debut = new Date(`${datePlanifiee}T${startStr}:00`);
    const fin = new Date(`${datePlanifiee}T${endStr}:00`);
    const periode = startStr < '12:00' ? 'matin' : startStr < '19:00' ? 'apres_midi' : 'nuit';
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    const code = `TRN-${datePlanifiee.replace(/-/g, '')}-${rand}`;

    setSubmitting(true);
    try {
      await createTournee({
        code,
        datePlanifiee,
        periode,
        heureDebutPrevue: debut.toISOString(),
        heureFinPrevue: fin.toISOString(),
        zoneId: targetZone,
        camionId: targetCamion,
        agentIds: [targetAgent],
        etapes: stopIds.map((ptId, idx) => ({ ordre: idx + 1, pointCollecteId: ptId })),
      });
      showSuccess(`Tournée ${code} planifiée avec succès.`);
      setStopIds([]);
      setWeekStart(getMondayOfWeek(new Date(datePlanifiee)));
      if (onCreated) await onCreated();
    } catch (err) {
      showError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="row g-4">
      {/* Colonne gauche : Formulaire rapide Nouvelle tournée (style maquette écotour) */}
      <div className="col-xl-4">
        <div className="eco-card p-4 h-100">
          <h2 className="h5 fw-bold mb-1">Nouvelle tournée</h2>
          <p className="text-muted small mb-4">Définissez votre prochaine collecte.</p>

          <form onSubmit={handleQuickPlan}>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Zone</label>
              <select
                className="form-select"
                value={effectiveZoneId}
                onChange={(e) => {
                  setZoneId(e.target.value);
                  setStopIds([]);
                }}
                required
              >
                {activeZones.map((z) => (
                  <option key={z._id} value={z._id}>
                    {z.nom} ({z.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-3">
              <label className="form-label small fw-semibold">Date</label>
              <input
                type="date"
                className="form-control"
                value={datePlanifiee}
                onChange={(e) => setDatePlanifiee(e.target.value)}
                required
              />
            </div>

            <div className="mb-3">
              <label className="form-label small fw-semibold">Créneau horaire</label>
              <select
                className="form-select"
                value={slot}
                onChange={(e) => setSlot(e.target.value)}
              >
                <option value="08:00-11:00">08:00 – 11:00</option>
                <option value="08:00-12:00">08:00 – 12:00</option>
                <option value="09:00-12:00">09:00 – 12:00</option>
                <option value="13:00-16:00">13:00 – 16:00</option>
                <option value="14:00-17:00">14:00 – 17:00</option>
              </select>
            </div>

            <div className="mb-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <label className="form-label small fw-semibold mb-0">Camion disponible</label>
                <span className="badge rounded-pill" style={{ backgroundColor: '#f0fdf4', color: '#15803d' }}>
                  {availableCamions.length} disponible(s)
                </span>
              </div>
              <select
                className="form-select"
                value={camionId || availableCamions[0]?._id || ''}
                onChange={(e) => setCamionId(e.target.value)}
                required
              >
                {camions.map((c) => {
                  const blocked = c.etat === 'en_maintenance' || c.etat === 'hors_service';
                  return (
                    <option key={c._id} value={c._id} disabled={blocked}>
                      {c.immatriculation} — {c.informationsTechniques?.marque || `${c.capaciteKg} kg`}
                      {blocked ? ` (${c.etat})` : ''}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="mb-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <label className="form-label small fw-semibold mb-0">Agent disponible</label>
                <span className="badge rounded-pill" style={{ backgroundColor: '#f0fdf4', color: '#15803d' }}>
                  {agents.length} disponible(s)
                </span>
              </div>
              <select
                className="form-select"
                value={agentId || agents[0]?.id || agents[0]?._id || ''}
                onChange={(e) => setAgentId(e.target.value)}
                required
              >
                {agents.map((a) => (
                  <option key={a.id || a._id} value={a.id || a._id}>
                    {a.prenom} {a.nom}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <label className="form-label small fw-semibold mb-0">Points de collecte</label>
                <span className="badge bg-light text-muted border">{stopIds.length} point(s)</span>
              </div>

              {stopIds.length > 0 && (
                <div className="d-flex flex-column gap-2 mb-2">
                  {stopIds.map((ptId, idx) => {
                    const pt = pointsMap[ptId];
                    return (
                      <div
                        key={ptId}
                        className="p-2 rounded-3 bg-light border d-flex align-items-center justify-content-between gap-2"
                      >
                        <div className="d-flex align-items-center gap-2 min-w-0">
                          <span
                            className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                            style={{
                              width: 24,
                              height: 24,
                              fontSize: '0.72rem',
                              backgroundColor: '#dcfce7',
                              color: '#15803d',
                            }}
                          >
                            {idx + 1}
                          </span>
                          <div className="small text-truncate">
                            <div className="fw-semibold text-dark text-truncate">{pt?.nom || ptId}</div>
                            <div className="text-muted text-truncate" style={{ fontSize: '0.7rem' }}>
                              {pt?.adresse}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-link text-muted p-0"
                          onClick={() => setStopIds((prev) => prev.filter((id) => id !== ptId))}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="input-group input-group-sm">
                <select
                  className="form-select"
                  value={pointToAdd}
                  onChange={(e) => setPointToAdd(e.target.value)}
                >
                  <option value="">+ Ajouter un point de collecte...</option>
                  {pointsForZone.map((pt) => (
                    <option key={pt._id} value={pt._id}>
                      {pt.code} — {pt.nom}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-outline-success"
                  onClick={handleAddStop}
                  disabled={!pointToAdd}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-eco w-100 py-2" disabled={submitting}>
              {submitting ? 'Planification...' : 'Planifier'}
            </button>
            <div className="text-center text-muted mt-2" style={{ fontSize: '0.72rem' }}>
              La disponibilité de l’équipe est vérifiée automatiquement (RG01–RG03).
            </div>
          </form>
        </div>
      </div>

      {/* Colonne droite : Calendrier Hebdomadaire (style maquette écotour) */}
      <div className="col-xl-8">
        <div className="eco-card overflow-hidden">
          <div className="p-3 p-md-4 bg-white border-bottom">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h2 className="h5 fw-bold mb-0">{weekRangeLabel}</h2>
                <div className="text-muted small">Semaine {getIsoWeekNumber(weekStart)}</div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <div className="btn-group btn-group-sm">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => shiftWeek(-7)}
                    aria-label="Semaine précédente"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => shiftWeek(7)}
                    aria-label="Semaine suivante"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setWeekStart(getMondayOfWeek(new Date()))}
                >
                  Aujourd&apos;hui
                </button>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-3 small">
              {zones.map((z) => {
                const pal = zoneColorMap[z._id] || ZONE_PALETTE[0];
                return (
                  <span key={z._id} className="d-inline-flex align-items-center gap-1 text-muted">
                    <span
                      className="rounded-circle d-inline-block"
                      style={{ width: 8, height: 8, backgroundColor: pal.dot }}
                    />
                    {z.nom}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="overflow-auto">
            {/* En-tête des 7 jours */}
            <div className="eco-cal-grid border-bottom bg-light bg-opacity-50">
              <div />
              {weekDays.map((day) => (
                <div
                  key={day.key}
                  className={`text-center py-2 border-start ${
                    day.isToday ? 'bg-success bg-opacity-10' : ''
                  }`}
                >
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                    {day.dayName}
                  </div>
                  <div
                    className={`mx-auto mt-1 fw-bold d-inline-flex align-items-center justify-content-center ${
                      day.isToday ? 'rounded-circle bg-success text-white' : 'text-dark'
                    }`}
                    style={{ width: 28, height: 28, fontSize: '0.88rem' }}
                  >
                    {day.dayNum}
                  </div>
                </div>
              ))}
            </div>

            {/* Grille horaire 07:00 -> 19:00 */}
            <div className="eco-cal-grid bg-white">
              <div className="d-flex flex-column">
                {HOURS.map((h) => (
                  <div
                    key={h}
                    className="text-end pe-2 text-muted"
                    style={{ height: 50, fontSize: '0.7rem', paddingTop: 2 }}
                  >
                    {String(h).padStart(2, '0')}:00
                  </div>
                ))}
              </div>

              {weekDays.map((day) => {
                const dayEvents = weekTournees.filter(
                  (t) => formatDateKey(t.heureDebutPrevue || t.datePlanifiee) === day.key
                );

                return (
                  <div key={day.key} className="eco-cal-day-col">
                    {dayEvents.map((t) => {
                      const dStart = new Date(t.heureDebutPrevue || t.datePlanifiee);
                      const dEnd = new Date(t.heureFinPrevue || dStart.getTime() + 2 * 3600000);
                      const startHour = dStart.getHours() + dStart.getMinutes() / 60;
                      const endHour = dEnd.getHours() + dEnd.getMinutes() / 60;
                      const topPx = Math.max(0, (startHour - 7) * 50);
                      const heightPx = Math.max(54, (endHour - startHour) * 50);

                      const pal = zoneColorMap[t.zoneId?._id || t.zoneId] || ZONE_PALETTE[0];
                      const agentName = t.agentIds?.[0]
                        ? `${t.agentIds[0].prenom?.[0] || ''}. ${t.agentIds[0].nom}`
                        : '—';

                      return (
                        <Link
                          key={t._id}
                          to={`/tournees/${t._id}`}
                          className="eco-cal-event"
                          style={{
                            top: `${topPx}px`,
                            height: `${heightPx}px`,
                            backgroundColor: pal.bg,
                            borderLeftColor: pal.border,
                            color: pal.text,
                          }}
                          title={`Ouvrir la tournée ${t.code}`}
                        >
                          <div style={{ opacity: 0.85, fontSize: '0.66rem' }}>
                            {formatTime(dStart)} – {formatTime(dEnd)}
                          </div>
                          <div className="fw-bold text-truncate">
                            {t.zoneId?.nom || t.code}
                          </div>
                          <div className="text-truncate" style={{ opacity: 0.85 }}>
                            {t.camionId?.immatriculation || '—'} · {(t.etapes || []).length} pts
                          </div>
                          <div className="text-truncate" style={{ opacity: 0.78 }}>
                            {agentName}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="px-4 py-2 bg-light border-top d-flex justify-content-between small text-muted">
            <span>
              {weekTournees.length} tournée(s) cette semaine · {totalWeekStops} point(s) de collecte
            </span>
            <span>Cliquez sur une tournée pour l&apos;ouvrir</span>
          </div>
        </div>
      </div>
    </div>
  );
}
