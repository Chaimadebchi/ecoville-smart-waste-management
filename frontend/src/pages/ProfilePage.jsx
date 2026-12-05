import { Mail, MapPin, Phone, Shield, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user } = useAuth();
  const initials = `${user?.prenom?.[0] || ''}${user?.nom?.[0] || ''}`.toUpperCase() || 'EC';

  return (
    <div className="row justify-content-center">
      <div className="col-lg-8">
        <div className="eco-card overflow-hidden">
          <div
            className="p-4 text-white d-flex align-items-center gap-3 flex-wrap"
            style={{ background: 'linear-gradient(135deg, #14532d 0%, #059669 100%)' }}
          >
            <div
              className="rounded-circle bg-white text-success fw-bold d-flex align-items-center justify-content-center shadow-sm"
              style={{ width: 64, height: 64, fontSize: '1.35rem' }}
            >
              {initials}
            </div>
            <div>
              <h2 className="h4 fw-bold mb-1">
                {user?.prenom} {user?.nom}
              </h2>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <span className="badge bg-white text-success rounded-pill px-3">
                  {user?.role}
                </span>
                <span className="badge bg-white bg-opacity-25 text-white rounded-pill px-3">
                  Statut : {user?.statut || 'ACTIF'}
                </span>
              </div>
            </div>
          </div>

          <div className="p-4">
            <h3 className="h6 fw-bold text-muted text-uppercase mb-3" style={{ fontSize: '0.75rem' }}>
              Informations du compte
            </h3>
            <div className="row g-3">
              <div className="col-sm-6">
                <div className="p-3 rounded-3 bg-light border d-flex align-items-center gap-3">
                  <User size={18} className="text-success flex-shrink-0" />
                  <div>
                    <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                      Nom complet
                    </div>
                    <div className="fw-semibold small">
                      {user?.prenom} {user?.nom}
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-sm-6">
                <div className="p-3 rounded-3 bg-light border d-flex align-items-center gap-3">
                  <Mail size={18} className="text-success flex-shrink-0" />
                  <div>
                    <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                      Email
                    </div>
                    <div className="fw-semibold small">{user?.email}</div>
                  </div>
                </div>
              </div>

              <div className="col-sm-6">
                <div className="p-3 rounded-3 bg-light border d-flex align-items-center gap-3">
                  <Shield size={18} className="text-success flex-shrink-0" />
                  <div>
                    <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                      Rôle attribué
                    </div>
                    <div className="fw-semibold small">{user?.roleNom || user?.role}</div>
                  </div>
                </div>
              </div>

              <div className="col-sm-6">
                <div className="p-3 rounded-3 bg-light border d-flex align-items-center gap-3">
                  <Phone size={18} className="text-success flex-shrink-0" />
                  <div>
                    <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                      Téléphone
                    </div>
                    <div className="fw-semibold small">{user?.telephone || 'Non renseigné'}</div>
                  </div>
                </div>
              </div>

              <div className="col-12">
                <div className="p-3 rounded-3 bg-light border d-flex align-items-center gap-3">
                  <MapPin size={18} className="text-success flex-shrink-0" />
                  <div>
                    <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                      Adresse
                    </div>
                    <div className="fw-semibold small">{user?.adresse || 'Non renseignée'}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
