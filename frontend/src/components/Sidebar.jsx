import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Leaf,
  Map as MapIcon,
  MapPin,
  MapPinned,
  ShieldCheck,
  Trash2,
  UserCircle,
  X,
} from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const isManager = [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);

  return (
    <>
      {open && (
        <div
          className="d-lg-none position-fixed top-0 start-0 w-100 h-100"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)', zIndex: 1035 }}
          onClick={onClose}
        />
      )}

      <aside className={`eco-sidebar ${open ? 'open' : ''}`}>
        <div className="p-3 d-flex align-items-center justify-content-between border-bottom border-white border-opacity-10">
          <div className="d-flex align-items-center gap-2">
            <div
              className="rounded-3 d-flex align-items-center justify-content-center"
              style={{ width: 38, height: 38, backgroundColor: '#10b981' }}
            >
              <Leaf size={20} color="#fff" />
            </div>
            <div>
              <div className="fw-bold lh-1" style={{ fontSize: '1.05rem' }}>
                EcoVille
              </div>
              <div className="text-white-50" style={{ fontSize: '0.7rem' }}>
                Smart Waste Platform
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-link text-white d-lg-none p-1"
            onClick={onClose}
            aria-label="Fermer le menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="p-3 flex-grow-1 d-flex flex-column gap-1 overflow-auto">
          <div
            className="text-uppercase text-white-50 fw-bold px-2 mb-1 mt-1"
            style={{ fontSize: '0.68rem', letterSpacing: '0.06em' }}
          >
            Pilotage
          </div>
          <NavLink
            to="/"
            end
            onClick={onClose}
            className={({ isActive }) => `eco-sidebar-link ${isActive ? 'active' : ''}`}
          >
            <LayoutDashboard size={18} />
            Tableau de bord
          </NavLink>

          <div
            className="text-uppercase text-white-50 fw-bold px-2 mb-1 mt-3"
            style={{ fontSize: '0.68rem', letterSpacing: '0.06em' }}
          >
            Référentiel
          </div>
          <NavLink
            to="/zones"
            onClick={onClose}
            className={({ isActive }) => `eco-sidebar-link ${isActive ? 'active' : ''}`}
          >
            <MapPin size={18} />
            Zones municipales
          </NavLink>
          <NavLink
            to="/points-collecte"
            onClick={onClose}
            className={({ isActive }) => `eco-sidebar-link ${isActive ? 'active' : ''}`}
          >
            <MapPinned size={18} />
            Points de collecte
          </NavLink>
          <NavLink
            to="/bacs"
            onClick={onClose}
            className={({ isActive }) => `eco-sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Trash2 size={18} />
            Bacs
          </NavLink>
          <NavLink
            to="/cartographie"
            onClick={onClose}
            className={({ isActive }) => `eco-sidebar-link ${isActive ? 'active' : ''}`}
          >
            <MapIcon size={18} />
            Cartographie GIS
          </NavLink>

          {isManager && (
            <>
              <div
                className="text-uppercase text-white-50 fw-bold px-2 mb-1 mt-3"
                style={{ fontSize: '0.68rem', letterSpacing: '0.06em' }}
              >
                Administration
              </div>
              <NavLink
                to="/gestion-espace"
                onClick={onClose}
                className={({ isActive }) => `eco-sidebar-link ${isActive ? 'active' : ''}`}
              >
                <ShieldCheck size={18} />
                Espace Gestion
              </NavLink>
            </>
          )}

          <div
            className="text-uppercase text-white-50 fw-bold px-2 mb-1 mt-3"
            style={{ fontSize: '0.68rem', letterSpacing: '0.06em' }}
          >
            Compte
          </div>
          <NavLink
            to="/profil"
            onClick={onClose}
            className={({ isActive }) => `eco-sidebar-link ${isActive ? 'active' : ''}`}
          >
            <UserCircle size={18} />
            Mon Profil
          </NavLink>
        </nav>

        <div className="p-3 border-top border-white border-opacity-10 small text-white-50">
          <div className="fw-semibold text-white">Projet S22</div>
          <div style={{ fontSize: '0.75rem' }}>Gestion urbaine durable</div>
        </div>
      </aside>
    </>
  );
}
