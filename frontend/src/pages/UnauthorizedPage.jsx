import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <div className="row justify-content-center py-4">
      <div className="col-md-7 col-lg-6">
        <div className="eco-card p-4 p-md-5 text-center">
          <div
            className="mx-auto mb-3 rounded-circle d-inline-flex align-items-center justify-content-center"
            style={{ width: 60, height: 60, backgroundColor: '#fef3c7', color: '#d97706' }}
          >
            <ShieldAlert size={28} />
          </div>
          <h2 className="h4 fw-bold mb-2">Accès refusé (403)</h2>
          <p className="text-muted small mb-4">
            Votre rôle actuel ne dispose pas des autorisations nécessaires pour accéder à cette
            ressource.
          </p>
          <Link to="/" className="btn btn-eco btn-sm px-4">
            Retour au tableau de bord
          </Link>
        </div>
      </div>
    </div>
  );
}
