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
      ? '<div style="font-size:0.78rem;color:#64748b;padding:6px 0;">Aucun bac rattaché pour ce filtre.</div>'
      : bacs
          .map((bac) => {
            const niveau = Math.min(100, Math.max(0, Number(bac.niveauRemplissage || 0)));
            const barColor =
              niveau >= 80 ? '#dc2626' : niveau >= 60 ? '#f59e0b' : '#10b981';
            const typeLabel = TYPE_LABELS[bac.type] || bac.type;
            const etatLabel = ETAT_LABELS[bac.etat] || bac.etat;
            const dispoBadge = bac.disponible
              ? '<span style="color:#047857;background:#ecfdf5;padding:1px 6px;border-radius:999px;font-size:0.68rem;font-weight:600;">Dispo</span>'
              : '<span style="color:#b91c1c;background:#fef2f2;padding:1px 6px;border-radius:999px;font-size:0.68rem;font-weight:600;">Indispo</span>';

            return `
              <div style="border:1px solid #e2e8f0;border-radius:8px;padding:6px 8px;margin-top:6px;background:#f8fafc;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <strong style="font-size:0.78rem;color:#0f172a;">${escapeHtml(bac.code)}</strong>
                  ${dispoBadge}
                </div>
                <div style="font-size:0.72rem;color:#475569;margin-top:2px;">
                  ${escapeHtml(typeLabel)} • ${escapeHtml(etatLabel)} • ${escapeHtml(bac.capaciteLitres)} L
                </div>
                <div style="display:flex;align-items:center;gap:6px;margin-top:4px;">
                  <div style="flex:1;height:6px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
                    <div style="width:${niveau}%;height:100%;background:${barColor};"></div>
                  </div>
                  <span style="font-size:0.72rem;font-weight:700;color:#0f172a;">${niveau}%</span>
                </div>
              </div>
            `;
          })
          .join('');

  return `
    <div style="padding:12px;font-family:'Plus Jakarta Sans',sans-serif;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
        <div>
          <div style="font-size:0.7rem;font-weight:700;color:${tone.color};text-transform:uppercase;letter-spacing:0.04em;">
            ${escapeHtml(point.code)} • ${escapeHtml(POINT_STATUT_LABELS[point.statut] || point.statut)}
          </div>
          <div style="font-size:0.92rem;font-weight:700;color:#0f172a;margin-top:2px;">
            ${escapeHtml(point.nom)}
          </div>
        </div>
        <span style="background:${tone.bgSoft};color:${tone.color};padding:2px 8px;border-radius:999px;font-size:0.68rem;font-weight:700;white-space:nowrap;">
          ${bacs.length} bac${bacs.length > 1 ? 's' : ''}
        </span>
      </div>
      <div style="font-size:0.76rem;color:#475569;margin-top:4px;">
        ${escapeHtml(point.adresse)}
      </div>
      <div style="font-size:0.74rem;color:#047857;font-weight:600;margin-top:4px;">
        Zone : ${zoneLabel}
      </div>
      <div style="font-size:0.7rem;color:#64748b;margin-top:2px;">
        GPS : ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}
      </div>
      <div style="margin-top:8px;border-top:1px solid #e2e8f0;padding-top:6px;max-height:190px;overflow-y:auto;">
        <div style="font-size:0.72rem;font-weight:700;color:#334155;">Bacs associés</div>
        ${bacsHtml}
      </div>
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

      const icon = L.divIcon({
        className: 'eco-custom-marker',
        html: `<div class="eco-marker-pin" style="background-color:${tone.color};"><span>${associatedBacs.length}</span></div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 34],
        popupAnchor: [0, -32],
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
