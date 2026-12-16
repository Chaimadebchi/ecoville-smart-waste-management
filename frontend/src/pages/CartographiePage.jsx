import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Crosshair,
  List,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { getZones } from '../services/zoneService';
import { getPointsCollecte } from '../services/pointCollecteService';
import { getBacs } from '../services/bacService';
import { extractLatLng, getPointMarkerTone } from '../utils/geo';
import EcoMap from '../components/EcoMap';
import EmptyState from '../components/EmptyState';

const TYPE_OPTIONS = [
  { value: 'ordures_menageres', label: 'Ordures ménagères' },
  { value: 'recyclable', label: 'Recyclable' },
  { value: 'verre', label: 'Verre' },
  { value: 'organique', label: 'Organique' },
];

export default function CartographiePage() {
  const [zones, setZones] = useState([]);
  const [points, setPoints] = useState([]);
  const [bacs, setBacs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [zoneFilter, setZoneFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [geoSearch, setGeoSearch] = useState('');
  const [listDrawerOpen, setListDrawerOpen] = useState(false);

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
      return true;
    });
  }, [bacs, typeFilter]);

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

      const ptBacs = bacsByPoint[pt._id] || [];
      if (typeFilter && ptBacs.length === 0) return false;

      if (q) {
        const matches =
          pt.code?.toLowerCase().includes(q) ||
          pt.nom?.toLowerCase().includes(q) ||
          pt.adresse?.toLowerCase().includes(q) ||
          pt.zoneId?.nom?.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [points, bacsByPoint, zoneFilter, typeFilter, geoSearch]);

  const filteredZones = useMemo(() => {
    if (!zoneFilter) return zones;
    return zones.filter((z) => z._id === zoneFilter);
  }, [zones, zoneFilter]);

  const resetFilters = () => {
    setZoneFilter('');
    setTypeFilter('');
    setGeoSearch('');
    setFocusedPointId(null);
    setFitTrigger((n) => n + 1);
  };

  if (error) {
    return (
      <div className="eco-card p-5 text-center">
        <div className="text-danger fw-semibold mb-2">{error}</div>
        <button type="button" className="btn btn-eco btn-sm" onClick={loadGisData}>
          Réessayer
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="eco-card p-5 text-center">
        <div className="spinner-border text-success spinner-border-sm me-2" />
        <span className="text-muted small">Chargement de la carte interactive...</span>
      </div>
    );
  }

  return (
    <div className="eco-map-wrapper">
      {/* Carte plein cadre */}
      {filteredPoints.length === 0 ? (
        <div className="h-100 d-flex align-items-center justify-content-center bg-white">
          <EmptyState
            icon={MapPin}
            title="Aucun point dans cette vue"
            description="Modifiez vos filtres pour afficher les points de collecte."
            action={
              <button type="button" className="btn btn-eco-outline btn-sm" onClick={resetFilters}>
                Réinitialiser
              </button>
            }
          />
        </div>
      ) : (
        <EcoMap
          zones={filteredZones}
          points={filteredPoints}
          bacsByPoint={bacsByPoint}
          focusedPointId={focusedPointId}
          fitTrigger={fitTrigger}
        />
      )}

      {/* Barre de filtres flottante en haut (style maquette) */}
      <div className="eco-map-float-top d-flex flex-wrap justify-content-between align-items-start gap-2">
        <div className="eco-map-float-card p-2 px-3 d-flex flex-wrap align-items-center gap-2">
          <SlidersHorizontal size={16} className="text-muted d-none d-sm-inline" />

          <div>
            <div className="text-muted" style={{ fontSize: '0.66rem', lineHeight: 1 }}>
              Zone
            </div>
            <select
              className="form-select form-select-sm border-0 bg-light mt-1"
              style={{ minWidth: 150 }}
              value={zoneFilter}
              onChange={(e) => {
                setZoneFilter(e.target.value);
                setFocusedPointId(null);
              }}
            >
              <option value="">Toutes les zones</option>
              {zones.map((z) => (
                <option key={z._id} value={z._id}>
                  {z.nom}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="text-muted" style={{ fontSize: '0.66rem', lineHeight: 1 }}>
              Type de déchet
            </div>
            <select
              className="form-select form-select-sm border-0 bg-light mt-1"
              style={{ minWidth: 145 }}
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setFocusedPointId(null);
              }}
            >
              <option value="">Tous les déchets</option>
              {TYPE_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="d-none d-md-block">
            <div className="text-muted" style={{ fontSize: '0.66rem', lineHeight: 1 }}>
              Recherche
            </div>
            <div className="input-group input-group-sm mt-1" style={{ width: 175 }}>
              <span className="input-group-text border-0 bg-light text-muted">
                <Search size={13} />
              </span>
              <input
                type="search"
                className="form-control border-0 bg-light"
                placeholder="Point, rue..."
                value={geoSearch}
                onChange={(e) => setGeoSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="ps-2 border-start lh-sm">
            <div className="fw-bold text-dark" style={{ fontSize: '0.95rem' }}>
              {filteredPoints.length} point{filteredPoints.length > 1 ? 's' : ''}
            </div>
            <div className="text-muted" style={{ fontSize: '0.7rem' }}>
              dans cette vue
            </div>
          </div>
        </div>

        <div className="eco-map-float-card p-1 d-flex align-items-center gap-1">
          <button
            type="button"
            className={`btn btn-sm d-inline-flex align-items-center gap-1 ${
              listDrawerOpen ? 'btn-eco' : 'btn-light'
            }`}
            onClick={() => setListDrawerOpen((prev) => !prev)}
          >
            <List size={15} />
            <span className="d-none d-sm-inline">Vue liste</span>
          </button>
          <button
            type="button"
            className="btn btn-light btn-sm"
            onClick={resetFilters}
            title="Recentrer la carte"
          >
            <Crosshair size={15} />
          </button>
          <button
            type="button"
            className="btn btn-light btn-sm"
            onClick={loadGisData}
            title="Actualiser"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* Légende flottante en bas à gauche (style maquette) */}
      <div className="eco-map-float-card eco-map-legend p-3">
        <div className="fw-bold small text-dark">Taux de remplissage</div>
        <div className="text-muted mb-2" style={{ fontSize: '0.7rem' }}>
          Niveau du bac le plus rempli du point
        </div>
        <div className="d-flex flex-wrap gap-3 small">
          <div>
            <div className="d-flex align-items-center gap-1 fw-semibold">
              <span className="rounded-circle d-inline-block" style={{ width: 9, height: 9, backgroundColor: '#16a34a' }} />
              Faible
            </div>
            <div className="text-muted" style={{ fontSize: '0.68rem' }}>0–59 %</div>
          </div>
          <div>
            <div className="d-flex align-items-center gap-1 fw-semibold">
              <span className="rounded-circle d-inline-block" style={{ width: 9, height: 9, backgroundColor: '#d97706' }} />
              Modéré
            </div>
            <div className="text-muted" style={{ fontSize: '0.68rem' }}>60–79 %</div>
          </div>
          <div>
            <div className="d-flex align-items-center gap-1 fw-semibold">
              <span className="rounded-circle d-inline-block" style={{ width: 9, height: 9, backgroundColor: '#dc2626' }} />
              Élevé
            </div>
            <div className="text-muted" style={{ fontSize: '0.68rem' }}>80–100 %</div>
          </div>
        </div>
      </div>

      {/* Tiroir flottant Vue Liste */}
      {listDrawerOpen && (
        <div className="eco-map-float-card eco-map-drawer p-3">
          <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
            <span className="fw-bold small">Points de collecte ({filteredPoints.length})</span>
            <button
              type="button"
              className="btn btn-link text-muted p-0"
              onClick={() => setListDrawerOpen(false)}
              aria-label="Fermer la liste"
            >
              <X size={16} />
            </button>
          </div>
          <div className="d-flex flex-column gap-2">
            {filteredPoints.map((pt) => {
              const ptBacs = bacsByPoint[pt._id] || [];
              const tone = getPointMarkerTone(pt, ptBacs);
              const maxFill =
                ptBacs.length > 0
                  ? Math.max(...ptBacs.map((b) => Number(b.niveauRemplissage || 0)))
                  : null;
              return (
                <button
                  key={pt._id}
                  type="button"
                  onClick={() => setFocusedPointId(pt._id)}
                  className={`text-start btn btn-sm p-2 rounded-3 border ${
                    focusedPointId === pt._id ? 'border-success bg-success bg-opacity-10' : 'bg-white'
                  }`}
                >
                  <div className="d-flex justify-content-between align-items-center gap-2">
                    <span className="fw-semibold text-dark text-truncate">{pt.nom}</span>
                    <span
                      className="badge rounded-pill"
                      style={{ backgroundColor: tone.bgSoft, color: tone.color }}
                    >
                      {maxFill !== null ? `${maxFill}%` : '—'}
                    </span>
                  </div>
                  <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
                    {pt.adresse} • {ptBacs.length} bac(s)
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
