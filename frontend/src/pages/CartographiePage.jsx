import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  Layers,
  MapPin,
  MapPinned,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { getZones } from '../services/zoneService';
import { getPointsCollecte } from '../services/pointCollecteService';
import { getBacs } from '../services/bacService';
import { extractLatLng, getPointMarkerTone } from '../utils/geo';
import EcoMap from '../components/EcoMap';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';

const TYPE_OPTIONS = [
  { value: 'ordures_menageres', label: 'Ordures ménagères' },
  { value: 'recyclable', label: 'Recyclable' },
  { value: 'verre', label: 'Verre' },
  { value: 'organique', label: 'Organique' },
];

const ETAT_OPTIONS = [
  { value: 'operationnel', label: 'Bac opérationnel' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'endommage', label: 'Bac endommagé' },
  { value: 'hors_service', label: 'Bac hors service' },
  { value: 'inactif', label: 'Point inactif' },
];

const LEGEND_ITEMS = [
  { color: '#10b981', label: 'Opérationnel (< 60%)' },
  { color: '#f59e0b', label: 'Attention (60–79% ou maintenance)' },
  { color: '#dc2626', label: 'Critique (≥ 80%, endommagé ou indispo)' },
  { color: '#64748b', label: 'Sans bac associé' },
];

export default function CartographiePage() {
  const [zones, setZones] = useState([]);
  const [points, setPoints] = useState([]);
  const [bacs, setBacs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [zoneFilter, setZoneFilter] = useState('');
  const [pointFilter, setPointFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [etatFilter, setEtatFilter] = useState('');
  const [geoSearch, setGeoSearch] = useState('');

  const [focusedPointId, setFocusedPointId] = useState(null);
  const [fitTrigger, setFitTrigger] = useState(0);

  const loadGisData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [zonesRes, pointsRes, bacsRes] = await Promise.all([
        getZones({ limit: 100 }),
        getPointsCollecte({ limit: 100 }),
        getBacs({ limit: 100 }),
      ]);
      setZones(zonesRes.data?.zones || []);
      setPoints(pointsRes.data?.points || []);
      setBacs(bacsRes.data?.bacs || []);
    } catch (err) {
      setError(err.message || 'Impossible de charger les données cartographiques.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGisData();
  }, [loadGisData]);

  const filteredBacs = useMemo(() => {
    return bacs.filter((bac) => {
      if (typeFilter && bac.type !== typeFilter) return false;
      if (etatFilter && etatFilter !== 'inactif' && bac.etat !== etatFilter) return false;
      return true;
    });
  }, [bacs, typeFilter, etatFilter]);

  const bacsByPoint = useMemo(() => {
    const grouped = {};
    filteredBacs.forEach((bac) => {
      const ptId = bac.pointCollecteId?._id || bac.pointCollecteId;
      if (!ptId) return;
      if (!grouped[ptId]) grouped[ptId] = [];
      grouped[ptId].push(bac);
    });
    return grouped;
  }, [filteredBacs]);

  const filteredPoints = useMemo(() => {
    const q = geoSearch.trim().toLowerCase();

    return points.filter((pt) => {
      if (!extractLatLng(pt.localisation)) return false;

      const ptZoneId = pt.zoneId?._id || pt.zoneId;
      if (zoneFilter && ptZoneId !== zoneFilter) return false;
      if (pointFilter && pt._id !== pointFilter) return false;

      const ptBacs = bacsByPoint[pt._id] || [];

      if (typeFilter && ptBacs.length === 0) return false;

      if (etatFilter) {
        if (etatFilter === 'inactif') {
          if (pt.statut !== 'inactif') return false;
        } else if (etatFilter === 'maintenance') {
          const hasMaintBac = ptBacs.length > 0;
          if (pt.statut !== 'maintenance' && !hasMaintBac) return false;
        } else if (ptBacs.length === 0) {
          return false;
        }
      }

      if (q) {
        const matchesPoint =
          pt.code?.toLowerCase().includes(q) ||
          pt.nom?.toLowerCase().includes(q) ||
          pt.adresse?.toLowerCase().includes(q) ||
          pt.zoneId?.nom?.toLowerCase().includes(q) ||
          pt.zoneId?.code?.toLowerCase().includes(q);
        const matchesBac = ptBacs.some((b) => b.code?.toLowerCase().includes(q));
        if (!matchesPoint && !matchesBac) return false;
      }

      return true;
    });
  }, [points, bacsByPoint, zoneFilter, pointFilter, typeFilter, etatFilter, geoSearch]);

  const filteredZones = useMemo(() => {
    if (!zoneFilter) return zones;
    return zones.filter((z) => z._id === zoneFilter);
  }, [zones, zoneFilter]);

  const stats = useMemo(() => {
    let totalDisplayedBacs = 0;
    let criticalPoints = 0;

    filteredPoints.forEach((pt) => {
      const ptBacs = bacsByPoint[pt._id] || [];
      totalDisplayedBacs += ptBacs.length;
      const tone = getPointMarkerTone(pt, ptBacs);
      if (tone.key === 'critique') criticalPoints += 1;
    });

    return {
      zonesCount: filteredZones.length,
      pointsCount: filteredPoints.length,
      bacsCount: totalDisplayedBacs,
      criticalPoints,
    };
  }, [filteredZones, filteredPoints, bacsByPoint]);

  const resetFilters = () => {
    setZoneFilter('');
    setPointFilter('');
    setTypeFilter('');
    setEtatFilter('');
    setGeoSearch('');
    setFocusedPointId(null);
    setFitTrigger((n) => n + 1);
  };

  const handleSelectZoneCard = (zId) => {
    setZoneFilter((prev) => (prev === zId ? '' : zId));
    setPointFilter('');
    setFocusedPointId(null);
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Zones municipales"
            value={stats.zonesCount}
            subtitle="Secteurs couverts"
            icon={Layers}
            tone="forest"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Points géolocalisés"
            value={stats.pointsCount}
            subtitle="Marqueurs GeoJSON actifs"
            icon={MapPinned}
            tone="success"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Bacs affichés"
            value={stats.bacsCount}
            subtitle="Conteneurs sur les points"
            icon={Trash2}
            tone="info"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Points critiques"
            value={stats.criticalPoints}
            subtitle="Remplissage ≥ 80% ou incident"
            icon={AlertTriangle}
            tone="warning"
          />
        </div>
      </div>

      <div className="eco-card p-3">
        <div className="row g-2 align-items-center">
          <div className="col-lg-3">
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-light border-end-0 text-muted">
                <Search size={15} />
              </span>
              <input
                type="search"
                className="form-control border-start-0"
                placeholder="Recherche géo : point, adresse, zone, bac..."
                value={geoSearch}
                onChange={(e) => {
                  setGeoSearch(e.target.value);
                  setFocusedPointId(null);
                }}
              />
            </div>
          </div>

          <div className="col-6 col-lg-2">
            <select
              className="form-select form-select-sm"
              value={zoneFilter}
              onChange={(e) => {
                setZoneFilter(e.target.value);
                setPointFilter('');
                setFocusedPointId(null);
              }}
              aria-label="Filtrer par zone"
            >
              <option value="">Toutes les zones</option>
              {zones.map((z) => (
                <option key={z._id} value={z._id}>
                  {z.code} — {z.nom}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-lg-2">
            <select
              className="form-select form-select-sm"
              value={pointFilter}
              onChange={(e) => {
                const val = e.target.value;
                setPointFilter(val);
                setFocusedPointId(val || null);
              }}
              aria-label="Filtrer par point de collecte"
            >
              <option value="">Tous les points</option>
              {points.map((pt) => (
                <option key={pt._id} value={pt._id}>
                  {pt.code} — {pt.nom}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-lg-2">
            <select
              className="form-select form-select-sm"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setFocusedPointId(null);
              }}
              aria-label="Filtrer par type de déchet"
            >
              <option value="">Tous types de bacs</option>
              {TYPE_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-lg-2">
            <select
              className="form-select form-select-sm"
              value={etatFilter}
              onChange={(e) => {
                setEtatFilter(e.target.value);
                setFocusedPointId(null);
              }}
              aria-label="Filtrer par état"
            >
              <option value="">Tous états</option>
              {ETAT_OPTIONS.map((et) => (
                <option key={et.value} value={et.value}>
                  {et.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-lg-1 d-flex gap-1 justify-content-lg-end">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm flex-grow-1 flex-lg-grow-0"
              onClick={resetFilters}
              title="Réinitialiser les filtres et recentrer"
            >
              <Crosshair size={15} />
            </button>
            <button
              type="button"
              className="btn btn-outline-success btn-sm flex-grow-1 flex-lg-grow-0"
              onClick={loadGisData}
              disabled={loading}
              title="Actualiser les données"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>
      </div>

      {error ? (
        <div className="eco-card p-4 text-center">
          <div className="text-danger fw-semibold mb-2">{error}</div>
          <button type="button" className="btn btn-eco btn-sm" onClick={loadGisData}>
            Réessayer
          </button>
        </div>
      ) : loading ? (
        <div className="eco-card p-5 text-center">
          <div className="spinner-border text-success spinner-border-sm me-2" />
          <span className="text-muted small">
            Chargement de la carte interactive et des données MongoDB...
          </span>
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="eco-card p-3">
              {filteredPoints.length === 0 ? (
                <EmptyState
                  icon={MapPin}
                  title="Aucun point géolocalisé à afficher"
                  description="Aucun point de collecte ne correspond aux filtres sélectionnés."
                  action={
                    <button
                      type="button"
                      className="btn btn-eco-outline btn-sm"
                      onClick={resetFilters}
                    >
                      Réinitialiser les filtres
                    </button>
                  }
                />
              ) : (
                <EcoMap
                  zones={filteredZones}
                  points={filteredPoints}
                  bacsByPoint={bacsByPoint}
                  focusedPointId={focusedPointId}
                  fitTrigger={fitTrigger}
                />
              )}

              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3 pt-2 border-top small">
                <div className="d-flex flex-wrap align-items-center gap-3">
                  <span className="fw-semibold text-muted">Légende :</span>
                  {LEGEND_ITEMS.map((item) => (
                    <span key={item.label} className="d-inline-flex align-items-center gap-1">
                      <span
                        className="rounded-circle d-inline-block"
                        style={{ width: 10, height: 10, backgroundColor: item.color }}
                      />
                      <span className="text-muted">{item.label}</span>
                    </span>
                  ))}
                </div>
                <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                  OpenStreetMap • Cliquez sur un marqueur pour voir les bacs
                </span>
              </div>
            </div>
          </div>

          <div className="col-lg-4 d-flex flex-column gap-3">
            <div className="eco-card p-3">
              <h2 className="h6 fw-bold mb-2">Zones municipales ({zones.length})</h2>
              {zones.length === 0 ? (
                <p className="text-muted small mb-0">Aucune zone enregistrée.</p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {zones.map((z) => {
                    const zonePoints = points.filter(
                      (p) => (p.zoneId?._id || p.zoneId) === z._id
                    );
                    const selected = zoneFilter === z._id;
                    return (
                      <button
                        key={z._id}
                        type="button"
                        onClick={() => handleSelectZoneCard(z._id)}
                        className={`text-start btn btn-sm p-2 rounded-3 border ${
                          selected ? 'border-success bg-success bg-opacity-10' : 'bg-light'
                        }`}
                      >
                        <div className="d-flex justify-content-between align-items-center">
                          <span className="fw-bold text-dark">
                            {z.code} — {z.nom}
                          </span>
                          <span
                            className={`badge rounded-pill ${
                              z.actif
                                ? 'bg-success bg-opacity-10 text-success'
                                : 'bg-secondary bg-opacity-10 text-secondary'
                            }`}
                          >
                            {z.actif ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <div className="text-muted mt-1" style={{ fontSize: '0.74rem' }}>
                          {zonePoints.length} point{zonePoints.length > 1 ? 's' : ''} de collecte
                          {!z.perimetre?.coordinates?.length && ' • Périmètre polygone non défini'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="eco-card p-3 flex-grow-1">
              <h2 className="h6 fw-bold mb-2">
                Points filtrés ({filteredPoints.length})
              </h2>
              {filteredPoints.length === 0 ? (
                <p className="text-muted small mb-0">Aucun point pour ces critères.</p>
              ) : (
                <div className="d-flex flex-column gap-2" style={{ maxHeight: 300, overflowY: 'auto' }}>
                  {filteredPoints.map((pt) => {
                    const ptBacs = bacsByPoint[pt._id] || [];
                    const tone = getPointMarkerTone(pt, ptBacs);
                    const active = focusedPointId === pt._id;
                    return (
                      <button
                        key={pt._id}
                        type="button"
                        onClick={() => setFocusedPointId(pt._id)}
                        className={`text-start btn btn-sm p-2 rounded-3 border ${
                          active ? 'border-success bg-success bg-opacity-10' : 'bg-white'
                        }`}
                      >
                        <div className="d-flex justify-content-between align-items-center gap-2">
                          <span className="fw-semibold text-dark text-truncate">
                            {pt.code} — {pt.nom}
                          </span>
                          <span
                            className="badge rounded-pill"
                            style={{ backgroundColor: tone.bgSoft, color: tone.color }}
                          >
                            {ptBacs.length} bac{ptBacs.length > 1 ? 's' : ''}
                          </span>
                        </div>
                        <div className="text-muted text-truncate" style={{ fontSize: '0.74rem' }}>
                          {pt.adresse}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
