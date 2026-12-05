import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const TUNIS_CENTER = [36.8008, 10.18];

export default function TestCartePage() {
  const mapContainerRef = useRef(null);
  const [diag, setDiag] = useState({
    width: 0,
    height: 0,
    cssLoaded: false,
    tilesLoaded: 0,
    tilesErrored: 0,
    lastTileError: '',
  });

  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el) return;

    const map = L.map(el, {
      center: TUNIS_CENTER,
      zoom: 14,
    });

    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });

    tileLayer.on('tileload', () => {
      setDiag((d) => ({ ...d, tilesLoaded: d.tilesLoaded + 1 }));
    });

    tileLayer.on('tileerror', (err) => {
      setDiag((d) => ({
        ...d,
        tilesErrored: d.tilesErrored + 1,
        lastTileError: err?.tile?.src || 'Erreur de chargement tuile',
      }));
    });

    tileLayer.addTo(map);

    const marker = L.circleMarker(TUNIS_CENTER, {
      radius: 10,
      color: '#14532d',
      weight: 3,
      fillColor: '#10b981',
      fillOpacity: 0.9,
    }).addTo(map);

    marker.bindPopup('<strong>Test Tunis</strong><br/>36.8008, 10.1800').openPopup();

    const hasLeafletCss =
      window.getComputedStyle(el).position === 'relative' ||
      el.classList.contains('leaflet-container');

    setDiag((d) => ({
      ...d,
      width: el.clientWidth,
      height: el.clientHeight,
      cssLoaded: hasLeafletCss,
    }));

    return () => {
      map.remove();
    };
  }, []);

  return (
    <div className="container py-4">
      <div className="eco-card p-4">
        <h1 className="h5 fw-bold mb-2">Test isolé Leaflet / OpenStreetMap — Tunis</h1>
        <p className="text-muted small mb-3">
          Centre fixe : <code>36.8008, 10.1800</code> • Conteneur hauteur explicite :{' '}
          <code>500px</code>
        </p>

        <div className="row g-2 mb-3 small">
          <div className="col-sm-3">
            <div className="p-2 bg-light rounded border">
              Conteneur : <strong>{diag.width} × {diag.height} px</strong>
            </div>
          </div>
          <div className="col-sm-3">
            <div className="p-2 bg-light rounded border">
              CSS Leaflet :{' '}
              <strong className={diag.cssLoaded ? 'text-success' : 'text-danger'}>
                {diag.cssLoaded ? 'Chargé' : 'Non détecté'}
              </strong>
            </div>
          </div>
          <div className="col-sm-3">
            <div className="p-2 bg-light rounded border">
              Tuiles chargées : <strong className="text-success">{diag.tilesLoaded}</strong>
            </div>
          </div>
          <div className="col-sm-3">
            <div className="p-2 bg-light rounded border">
              Erreurs tuiles :{' '}
              <strong className={diag.tilesErrored > 0 ? 'text-danger' : 'text-muted'}>
                {diag.tilesErrored}
              </strong>
            </div>
          </div>
        </div>

        {diag.lastTileError && (
          <div className="alert alert-warning py-2 small">
            Dernière tuile en erreur : <code>{diag.lastTileError}</code>
          </div>
        )}

        <div
          ref={mapContainerRef}
          style={{ width: '100%', height: '500px', borderRadius: '12px' }}
          className="border"
        />
      </div>
    </div>
  );
}
