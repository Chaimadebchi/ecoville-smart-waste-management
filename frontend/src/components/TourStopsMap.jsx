import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { extractLatLng } from '../utils/geo';

const DEFAULT_CENTER = [36.8065, 10.1815];

const ETAPE_COLORS = {
  collecte: '#10b981',
  en_attente: '#3b82f6',
  ignore: '#f59e0b',
  incident: '#dc2626',
};

const ETAPE_LABELS = {
  collecte: 'Collectée',
  en_attente: 'En attente',
  ignore: 'Ignorée',
  incident: 'Incident',
};

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export default function TourStopsMap({ etapes = [] }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const sorted = [...etapes].sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
    const latLngs = [];

    sorted.forEach((etape, idx) => {
      const pt = etape.pointCollecteId;
      const pos = extractLatLng(pt?.localisation);
      if (!pos) return;

      const color = ETAPE_COLORS[etape.statut] || ETAPE_COLORS.en_attente;
      const orderNum = etape.ordre || idx + 1;

      const icon = L.divIcon({
        className: 'eco-custom-marker',
        html: `<div class="eco-marker-pin" style="background-color:${color};"><span>${orderNum}</span></div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 34],
        popupAnchor: [0, -32],
      });

      const marker = L.marker([pos.lat, pos.lng], { icon });
      marker.bindPopup(
        `<div style="padding:10px;font-family:'Plus Jakarta Sans',sans-serif;">
          <div style="font-size:0.72rem;font-weight:700;color:${color};">
            ÉTAPE #${orderNum} • ${escapeHtml(ETAPE_LABELS[etape.statut] || etape.statut)}
          </div>
          <div style="font-weight:700;font-size:0.9rem;color:#0f172a;margin-top:2px;">
            ${escapeHtml(pt?.code)} — ${escapeHtml(pt?.nom)}
          </div>
          <div style="font-size:0.76rem;color:#475569;margin-top:2px;">
            ${escapeHtml(pt?.adresse)}
          </div>
          <div style="font-size:0.74rem;color:#334155;margin-top:6px;">
            Quantité collectée : <strong>${Number(etape.quantiteCollecteeKg || 0)} kg</strong>
          </div>
          ${
            etape.commentaire
              ? `<div style="font-size:0.74rem;color:#64748b;margin-top:4px;">Note : ${escapeHtml(etape.commentaire)}</div>`
              : ''
          }
        </div>`,
        { className: 'eco-leaflet-popup' }
      );
      marker.addTo(layer);
      latLngs.push([pos.lat, pos.lng]);
    });

    if (latLngs.length >= 2) {
      L.polyline(latLngs, {
        color: '#14532d',
        weight: 3,
        opacity: 0.75,
        dashArray: '6, 8',
      }).addTo(layer);
    }

    if (latLngs.length > 0) {
      map.fitBounds(latLngs, { padding: [40, 40], maxZoom: 16 });
    } else {
      map.setView(DEFAULT_CENTER, 13);
    }
  }, [etapes]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '320px', borderRadius: '12px', zIndex: 1 }}
      className="border"
    />
  );
}
