import { LogOut, Menu } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const PAGE_TITLES = {
  '/': 'Tableau de bord',
  '/zones': 'Zones municipales',
  '/points-collecte': 'Points de collecte',
  '/bacs': 'Gestion des bacs',
  '/cartographie': 'Cartographie interactive (GIS)',
  '/profil': 'Mon Profil',
  '/gestion-espace': 'Espace Gestion',
  '/non-autorise': 'Accès refusé',
};

export default function Header({ onOpenSidebar }) {
  const { user, logout } = useAuth();
  const { showInfo } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const pageTitle = PAGE_TITLES[location.pathname] || 'EcoVille';
  const initials = `${user?.prenom?.[0] || ''}${user?.nom?.[0] || ''}`.toUpperCase() || 'EC';

  const handleLogout = () => {
    logout();
    showInfo('Vous avez été déconnecté.');
    navigate('/login');
  };

  return (
    <header className="eco-header px-3 px-md-4 py-3 d-flex align-items-center justify-content-between gap-3">
      <div className="d-flex align-items-center gap-3">
        <button
          type="button"
          className="btn btn-light btn-sm d-lg-none border"
          onClick={onOpenSidebar}
          aria-label="Ouvrir le menu"
        >
          <Menu size={18} />
        </button>
        <div>
          <h1 className="h6 fw-bold mb-0">{pageTitle}</h1>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
            EcoVille – Smart Urban Waste Management
          </div>
        </div>
      </div>

      <div className="d-flex align-items-center gap-3">
        <div className="d-flex align-items-center gap-2">
          <span className="eco-avatar">{initials}</span>
          <div className="d-none d-sm-block text-start lh-sm">
            <div className="small fw-semibold">
              {user?.prenom} {user?.nom}
            </div>
            <span
              className="badge rounded-pill"
              style={{
                backgroundColor: '#ecfdf5',
                color: '#047857',
                fontSize: '0.68rem',
              }}
            >
              {user?.role}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
          onClick={handleLogout}
          title="Déconnexion"
        >
          <LogOut size={15} />
          <span className="d-none d-md-inline">Déconnexion</span>
        </button>
      </div>
    </header>
  );
}
