import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  extractLatLng,
  getPointMarkerTone,
  zonePolygonToLeafletLatLngs,
} from '../utils/geo';

const DEFAULT_CENTER = [36.8065, 10.1815];
const DEFAULT_ZOOM = 13;

const TYPE_LABELS = {
  ordures_menageres: 'Ordures ménagères',
  recyclable: 'Recyclable',
  verre: 'Verre',
  organique: 'Organique',
};

const ETAT_LABELS = {
  operationnel: 'Opérationnel',
  endommage: 'Endommagé',
  maintenance: 'Maintenance',
  hors_service: 'Hors service',
};

const POINT_STATUT_LABELS = {
  actif: 'Actif',
  maintenance: 'Maintenance',
  inactif: 'Inactif',
};

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const buildPopupHtml = (point, bacs, tone, pos) => {
  const zoneLabel = point.zoneId
    ? `${escapeHtml(point.zoneId.code)} — ${escapeHtml(point.zoneId.nom)}`
    : 'Non rattachée';

  const bacsHtml =
    bacs.length === 0
      ? '<div style="font-size:0.78rem;color:#64748b;padding:8px 0;">Aucun bac rattaché pour ce filtre.</div>'
      : bacs
          .map((bac) => {
            const niveau = Math.min(100, Math.max(0, Number(bac.niveauRemplissage || 0)));
            const barColor =
              niveau >= 80 ? '#dc2626' : niveau >= 60 ? '#d97706' : '#16a34a';
            const typeLabel = TYPE_LABELS[bac.type] || bac.type;

            return `
              <div style="padding:8px 0;border-bottom:1px solid #f1f5f9;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
                  <div>
                    <div style="font-size:0.8rem;font-weight:700;color:#172033;">${escapeHtml(typeLabel)}</div>
                    <div style="font-size:0.7rem;color:#64748b;">${escapeHtml(bac.code)} · ${escapeHtml(bac.capaciteLitres)} L</div>
                  </div>
                  <span style="font-size:0.84rem;font-weight:700;color:${barColor};">${niveau} %</span>
                </div>
                <div style="height:5px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
                  <div style="width:${niveau}%;height:100%;background:${barColor};border-radius:999px;"></div>
                </div>
              </div>
            `;
          })
          .join('');

  return `
    <div style="padding:14px;font-family:'Plus Jakarta Sans',sans-serif;">
      <div style="font-size:0.95rem;font-weight:700;color:#172033;">
        ${escapeHtml(point.nom)}
      </div>
      <div style="font-size:0.75rem;color:#64748b;margin-top:2px;">
        ${escapeHtml(point.adresse)} · ${zoneLabel}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;padding-bottom:6px;border-bottom:1px solid #e2e8f0;font-size:0.74rem;font-weight:600;color:#475569;">
        <span>${bacs.length} bac${bacs.length > 1 ? 's' : ''} à ce point</span>
        <span style="color:#94a3b8;">Remplissage</span>
      </div>
      <div style="max-height:190px;overflow-y:auto;">
        ${bacsHtml}
      </div>
      <a href="/bacs" style="display:block;text-align:center;margin-top:10px;padding:8px 12px;background:#16a34a;color:#ffffff;border-radius:10px;text-decoration:none;font-size:0.8rem;font-weight:600;">
        Voir les bacs →
      </a>
    </div>
  `;
};

export default function EcoMap({
  zones = [],
  points = [],
  bacsByPoint = {},
  focusedPointId = null,
  fitTrigger = 0,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef(null);
  const markersByIdRef = useRef({});

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layersRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
      markersByIdRef.current = {};
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layersRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    markersByIdRef.current = {};

    const bounds = [];

    zones.forEach((zone) => {
      const latLngs = zonePolygonToLeafletLatLngs(zone);
      if (!latLngs) return;

      const polygon = L.polygon(latLngs, {
        color: zone.actif ? '#10b981' : '#94a3b8',
        weight: 2,
        fillColor: zone.actif ? '#10b981' : '#94a3b8',
        fillOpacity: 0.12,
      });

      polygon.bindPopup(
        `<div style="padding:8px;font-family:'Plus Jakarta Sans',sans-serif;">
          <strong>${escapeHtml(zone.code)} — ${escapeHtml(zone.nom)}</strong><br/>
          <span style="font-size:0.78rem;color:#475569;">${zone.actif ? 'Zone active' : 'Zone inactive'}</span>
        </div>`
      );
      polygon.addTo(layerGroup);
      latLngs[0].forEach((coord) => bounds.push(coord));
    });

    points.forEach((pt) => {
      const pos = extractLatLng(pt.localisation);
      if (!pos) return;

      const associatedBacs = bacsByPoint[pt._id] || [];
      const tone = getPointMarkerTone(pt, associatedBacs);
      const maxFill =
        associatedBacs.length > 0
          ? Math.max(...associatedBacs.map((b) => Number(b.niveauRemplissage || 0)))
          : null;
      const markerLabel = maxFill !== null ? `${Math.round(maxFill)}` : '—';

      const icon = L.divIcon({
        className: 'eco-custom-marker',
        html: `<div class="eco-marker-circle" style="background-color:${tone.color};" title="${escapeHtml(pt.nom)}">${markerLabel}</div>`,
        iconSize: [38, 38],
        iconAnchor: [19, 19],
        popupAnchor: [0, -20],
      });

      const marker = L.marker([pos.lat, pos.lng], { icon });
      marker.bindPopup(buildPopupHtml(pt, associatedBacs, tone, pos), {
        className: 'eco-leaflet-popup',
        maxWidth: 330,
      });

      marker.addTo(layerGroup);
      markersByIdRef.current[pt._id] = marker;
      bounds.push([pos.lat, pos.lng]);
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 16 });
    } else {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
    }
  }, [zones, points, bacsByPoint, fitTrigger]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedPointId) return;

    const marker = markersByIdRef.current[focusedPointId];
    if (marker) {
      map.setView(marker.getLatLng(), 17, { animate: true });
      marker.openPopup();
    }
  }, [focusedPointId]);

  return <div ref={containerRef} className="eco-map-container border" />;
}
