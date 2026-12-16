import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Leaf, LogOut, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getNavigationByRole, ROLE_LABELS } from '../config/navigation';
import UserAvatar from './UserAvatar';

export default function Sidebar({ open, collapsed, onClose, onToggleCollapse }) {
  const { user, logout } = useAuth();
  const { showInfo } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const role = user?.role;
  const navSections = getNavigationByRole(role);
  const initials = `${user?.prenom?.[0] || ''}${user?.nom?.[0] || ''}`.toUpperCase() || 'EC';

  const handleLogout = () => {
    logout();
    showInfo('Vous avez été déconnecté.');
    navigate('/login');
  };

  const isItemActive = (item, routerActive) => {
    if (item.to.includes('?')) {
      return `${location.pathname}${location.search}` === item.to;
    }
    if (item.to === '/reclamations' && location.search.includes('nouvelle=1')) {
      return false;
    }
    return routerActive;
  };

  return (
    <>
      {open && (
        <div
          className="d-lg-none position-fixed top-0 start-0 w-100 h-100"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)', zIndex: 1035 }}
          onClick={onClose}
        />
      )}

      <aside className={`eco-sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
        <div className="p-3 d-flex align-items-center justify-content-between border-bottom">
          <div className="d-flex align-items-center gap-2 overflow-hidden">
            <div
              className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
              style={{ width: 38, height: 38, backgroundColor: '#16a34a' }}
            >
              <Leaf size={20} color="#ffffff" />
            </div>
            {!collapsed && (
              <div className="text-truncate">
                <div className="fw-bold lh-1" style={{ fontSize: '1.05rem', color: '#172033' }}>
                  ÉcoVille
                </div>
                <div className="text-muted text-truncate" style={{ fontSize: '0.68rem', letterSpacing: '0.03em' }}>
                  GESTION DES DÉCHETS
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn btn-light btn-sm border d-none d-lg-inline-flex p-1"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Déplier la barre latérale' : 'Réduire la barre latérale'}
            title={collapsed ? 'Déplier' : 'Réduire'}
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>

          <button
            type="button"
            className="btn btn-light btn-sm border d-lg-none p-1"
            onClick={onClose}
            aria-label="Fermer le menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="p-2 flex-grow-1 d-flex flex-column overflow-auto" aria-label="Navigation principale">
          {navSections.map((section) => (
            <div key={section.label} className="mb-1">
              {!collapsed && <div className="eco-sidebar-section">{section.label}</div>}
              <div className="d-flex flex-column gap-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `eco-sidebar-link ${isItemActive(item, isActive) ? 'active' : ''}`
                      }
                    >
                      <Icon size={18} className="flex-shrink-0" />
                      {!collapsed && <span className="text-truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-top bg-light bg-opacity-50">
          <div className={`d-flex align-items-center ${collapsed ? 'justify-content-center' : 'justify-content-between'} gap-2`}>
            <div className="d-flex align-items-center gap-2 min-w-0">
              <UserAvatar user={user} size={36} radius="10px" />
              {!collapsed && (
                <div className="min-w-0 lh-sm">
                  <div className="small fw-semibold text-truncate text-dark">
                    {user?.prenom} {user?.nom}
                  </div>
                  <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
                    {ROLE_LABELS[role] || role}
                  </div>
                </div>
              )}
            </div>
            {!collapsed && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm p-1 d-inline-flex align-items-center"
                onClick={handleLogout}
                title="Déconnexion"
                aria-label="Déconnexion"
              >
                <LogOut size={15} />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
