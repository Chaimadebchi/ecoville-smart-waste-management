import { useEffect, useState } from 'react';
import { Bell, ChevronRight, LogOut, Menu } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getMyNotifications } from '../services/notificationService';
import UserAvatar from './UserAvatar';

const ROUTE_META = {
  '/': { title: 'Tableau de bord', section: 'Pilotage' },
  '/zones': { title: 'Zones municipales', section: 'Territoire & GIS' },
  '/points-collecte': { title: 'Points de collecte', section: 'Territoire & GIS' },
  '/bacs': { title: 'Gestion des bacs', section: 'Territoire & GIS' },
  '/cartographie': { title: 'Cartographie interactive (GIS)', section: 'Territoire & GIS' },
  '/camions': { title: 'Gestion des camions', section: 'Flotte & Opérations' },
  '/maintenances': { title: 'Suivi des maintenances', section: 'Flotte & Opérations' },
  '/tournees': { title: 'Planification des tournées', section: 'Flotte & Opérations' },
  '/tournees/nouvelle': { title: 'Nouvelle tournée', section: 'Tournées' },
  '/mes-tournees': { title: 'Mes tournées affectées', section: 'Terrain' },
  '/releves': { title: 'Relevés de remplissage', section: 'Suivi & Citoyens' },
  '/alertes': { title: 'Alertes & Seuils', section: 'Suivi & Citoyens' },
  '/reclamations': { title: 'Réclamations citoyennes', section: 'Suivi & Citoyens' },
  '/notifications': { title: 'Notifications', section: 'Suivi & Citoyens' },
  '/rapports': { title: 'Rapports & Export CSV', section: 'Suivi & Citoyens' },
  '/utilisateurs': { title: 'Utilisateurs & Rôles', section: 'Administration' },
  '/profil': { title: 'Mon profil', section: 'Compte' },
  '/non-autorise': { title: 'Accès refusé', section: 'Sécurité' },
};

const resolveRouteMeta = (pathname) => {
  if (ROUTE_META[pathname]) return ROUTE_META[pathname];
  if (pathname.startsWith('/camions/')) {
    return { title: 'Détails du camion', section: 'Camions' };
  }
  if (pathname.endsWith('/modifier') && pathname.startsWith('/tournees/')) {
    return { title: 'Modifier la tournée', section: 'Tournées' };
  }
  if (pathname.startsWith('/tournees/')) {
    return { title: 'Détails & exécution', section: 'Tournées' };
  }
  return { title: 'EcoVille', section: 'Plateforme' };
};

export default function Header({ onOpenSidebar }) {
  const { user, logout } = useAuth();
  const { showInfo } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const meta = resolveRouteMeta(location.pathname);
  const initials = `${user?.prenom?.[0] || ''}${user?.nom?.[0] || ''}`.toUpperCase() || 'EC';
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    getMyNotifications({ lue: false, limit: 1 })
      .then((res) => {
        if (active) setUnreadCount(res.data?.unreadCount ?? res.unreadCount ?? 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    showInfo('Vous avez été déconnecté.');
    navigate('/login');
  };

  return (
    <header className="eco-header px-3 px-md-4 py-2 py-md-3 d-flex align-items-center justify-content-between gap-3">
      <div className="d-flex align-items-center gap-3 min-w-0">
        <button
          type="button"
          className="btn btn-light btn-sm d-lg-none border"
          onClick={onOpenSidebar}
          aria-label="Ouvrir le menu"
        >
          <Menu size={18} />
        </button>

        <div className="min-w-0">
          <nav aria-label="Fil d'Ariane" className="d-none d-sm-flex align-items-center gap-1 text-muted" style={{ fontSize: '0.74rem' }}>
            <Link to="/" className="text-muted text-decoration-none">
              EcoVille
            </Link>
            <ChevronRight size={12} />
            <span>{meta.section}</span>
            <ChevronRight size={12} />
            <span className="text-dark fw-medium">{meta.title}</span>
          </nav>
          <h1 className="h6 fw-bold mb-0 text-truncate">{meta.title}</h1>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 gap-md-3">
        <Link
          to="/notifications"
          className="btn btn-light btn-sm border position-relative d-inline-flex align-items-center justify-content-center"
          style={{ width: 36, height: 36 }}
          title="Mes notifications"
          aria-label="Mes notifications"
        >
          <Bell size={16} />
          {unreadCount > 0 && (
            <span
              className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
              style={{ fontSize: '0.62rem' }}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>

        <Link
          to="/profil"
          className="d-flex align-items-center gap-2 text-decoration-none text-dark"
          title="Accéder à mon profil"
        >
          <UserAvatar user={user} size={36} radius="10px" />
          <div className="d-none d-md-block text-start lh-sm">
            <div className="small fw-semibold">
              {user?.prenom} {user?.nom}
            </div>
            <span
              className="badge rounded-pill"
              style={{
                backgroundColor: '#f0fdf4',
                color: '#15803d',
                fontSize: '0.68rem',
              }}
            >
              {user?.role}
            </span>
          </div>
        </Link>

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
