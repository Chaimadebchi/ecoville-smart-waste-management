/**
 * Utilitaires GeoJSON & préparation cartographie Leaflet / OpenStreetMap.
 * Convention GeoJSON : [longitude, latitude]
 * Convention Leaflet : [latitude, longitude]
 */

export const isValidLatitude = (lat) =>
  typeof lat === 'number' && !Number.isNaN(lat) && lat >= -90 && lat <= 90;

export const isValidLongitude = (lng) =>
  typeof lng === 'number' && !Number.isNaN(lng) && lng >= -180 && lng <= 180;

export const toGeoJsonPoint = (latitude, longitude) => {
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!isValidLatitude(lat) || !isValidLongitude(lng)) {
    return null;
  }
  return {
    type: 'Point',
    coordinates: [lng, lat],
  };
};

export const extractLatLng = (localisation) => {
  const coords = localisation?.coordinates;
  if (!Array.isArray(coords) || coords.length !== 2) {
    return null;
  }
  const [lng, lat] = coords;
  if (!isValidLatitude(lat) || !isValidLongitude(lng)) {
    return null;
  }
  return { lat, lng };
};

export const toLeafletLatLng = (point) => {
  const pos = extractLatLng(point?.localisation);
  return pos ? [pos.lat, pos.lng] : null;
};

export const pointsToGeoJsonFeatureCollection = (points = []) => ({
  type: 'FeatureCollection',
  features: points
    .filter((pt) => extractLatLng(pt?.localisation) !== null)
    .map((pt) => ({
      type: 'Feature',
      id: pt._id,
      geometry: pt.localisation,
      properties: {
        id: pt._id,
        code: pt.code,
        nom: pt.nom,
        adresse: pt.adresse,
        statut: pt.statut,
        zone: pt.zoneId
          ? { id: pt.zoneId._id, code: pt.zoneId.code, nom: pt.zoneId.nom }
          : null,
      },
    })),
});

export const getOpenStreetMapUrl = (lat, lng, zoom = 16) =>
  `https://www.openstreetmap.org/?mlat=${encodeURIComponent(lat)}&mlon=${encodeURIComponent(lng)}#map=${zoom}/${encodeURIComponent(lat)}/${encodeURIComponent(lng)}`;

export const zonePolygonToLeafletLatLngs = (zone) => {
  const rings = zone?.perimetre?.coordinates;
  if (zone?.perimetre?.type !== 'Polygon' || !Array.isArray(rings) || rings.length === 0) {
    return null;
  }
  const converted = rings
    .map((ring) =>
      Array.isArray(ring)
        ? ring
            .filter(
              (coord) =>
                Array.isArray(coord) &&
                coord.length >= 2 &&
                isValidLongitude(coord[0]) &&
                isValidLatitude(coord[1])
            )
            .map(([lng, lat]) => [lat, lng])
        : []
    )
    .filter((ring) => ring.length >= 3);

  return converted.length > 0 ? converted : null;
};

export const getPointMarkerTone = (point, associatedBacs = []) => {
  if (point?.statut === 'inactif') {
    return {
      key: 'critique',
      label: 'Point inactif',
      color: '#dc2626',
      bgSoft: '#fef2f2',
    };
  }
  if (point?.statut === 'maintenance') {
    return {
      key: 'maintenance',
      label: 'Point en maintenance',
      color: '#f59e0b',
      bgSoft: '#fffbeb',
    };
  }
  if (!associatedBacs.length) {
    return {
      key: 'empty',
      label: 'Aucun bac associé',
      color: '#64748b',
      bgSoft: '#f8fafc',
    };
  }

  const hasUnavailable = associatedBacs.some(
    (b) => !b.disponible || b.etat === 'hors_service' || b.etat === 'endommage'
  );
  const maxFill = Math.max(...associatedBacs.map((b) => Number(b.niveauRemplissage || 0)));

  if (maxFill >= 80 || hasUnavailable) {
    return {
      key: 'critique',
      label: maxFill >= 80 ? 'Remplissage critique (≥ 80%)' : 'Bac indisponible / endommagé',
      color: '#dc2626',
      bgSoft: '#fef2f2',
    };
  }

  const hasMaint = associatedBacs.some((b) => b.etat === 'maintenance');
  if (maxFill >= 60 || hasMaint) {
    return {
      key: 'attention',
      label: hasMaint ? 'Bac en maintenance' : 'Remplissage élevé (60–79%)',
      color: '#f59e0b',
      bgSoft: '#fffbeb',
    };
  }

  return {
    key: 'ok',
    label: 'Opérationnel (< 60%)',
    color: '#10b981',
    bgSoft: '#ecfdf5',
  };
};

export const bacsToGeoJsonFeatureCollection = (bacs = []) => ({
  type: 'FeatureCollection',
  features: bacs
    .filter((bac) => extractLatLng(bac?.pointCollecteId?.localisation) !== null)
    .map((bac) => ({
      type: 'Feature',
      id: bac._id,
      geometry: bac.pointCollecteId.localisation,
      properties: {
        id: bac._id,
        code: bac.code,
        type: bac.type,
        capaciteLitres: bac.capaciteLitres,
        niveauRemplissage: bac.niveauRemplissage,
        etat: bac.etat,
        disponible: bac.disponible,
        emplacementPrecision: bac.emplacementPrecision,
        pointCollecte: {
          id: bac.pointCollecteId._id,
          code: bac.pointCollecteId.code,
          nom: bac.pointCollecteId.nom,
          adresse: bac.pointCollecteId.adresse,
        },
      },
    })),
});
