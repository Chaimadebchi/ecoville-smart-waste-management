import { useEffect, useState } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';
import { fetchReclamationPhotoBlobUrl } from '../services/reclamationService';

export default function ReclamationPhotoGallery({ reclamationId, photos = [] }) {
  const [loadedPhotos, setLoadedPhotos] = useState([]);
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    if (!reclamationId || !photos || photos.length === 0) {
      setLoadedPhotos([]);
      return undefined;
    }

    let cancelled = false;
    const createdUrls = [];

    Promise.all(
      photos.map(async (photo) => {
        try {
          const url = await fetchReclamationPhotoBlobUrl(reclamationId, photo.filename);
          createdUrls.push(url);
          return { ...photo, url, error: false };
        } catch {
          return { ...photo, url: null, error: true };
        }
      })
    ).then((items) => {
      if (!cancelled) setLoadedPhotos(items);
    });

    return () => {
      cancelled = true;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [reclamationId, photos]);

  if (!photos || photos.length === 0) return null;

  return (
    <div className="mb-3">
      <div className="small fw-bold mb-2 d-flex align-items-center gap-1">
        <ImageIcon size={14} className="text-success" />
        Photos jointes ({photos.length})
      </div>
      <div className="d-flex flex-wrap gap-2">
        {loadedPhotos.map((p) => (
          <div
            key={p._id || p.filename}
            className="border rounded-3 overflow-hidden bg-light position-relative"
            style={{ width: 96, height: 96 }}
          >
            {p.url ? (
              <button
                type="button"
                className="btn p-0 w-100 h-100 border-0"
                onClick={() => setLightbox(p)}
                title={`Agrandir ${p.originalName || p.filename}`}
              >
                <img
                  src={p.url}
                  alt={p.originalName || 'Photo réclamation'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </button>
            ) : (
              <div className="w-100 h-100 d-flex align-items-center justify-content-center text-muted small">
                {p.error ? 'Erreur' : '...'}
              </div>
            )}
          </div>
        ))}
      </div>

      {lightbox && (
        <div
          className="modal d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.75)' }}
          onClick={() => setLightbox(null)}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content border-0 rounded-4 overflow-hidden">
              <div className="modal-header py-2 px-3">
                <span className="small fw-semibold text-truncate">
                  {lightbox.originalName || lightbox.filename}
                </span>
                <button
                  type="button"
                  className="btn btn-link text-muted p-1"
                  onClick={() => setLightbox(null)}
                  aria-label="Fermer"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="modal-body p-0 bg-dark text-center">
                <img
                  src={lightbox.url}
                  alt={lightbox.originalName || 'Aperçu photo'}
                  style={{ maxWidth: '100%', maxHeight: '75vh', objectFit: 'contain' }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
