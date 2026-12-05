import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ROLES, useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-success shadow-sm">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/">
          Collecte Déchets
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mainNavbar"
          aria-controls="mainNavbar"
          aria-expanded="false"
          aria-label="Afficher la navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div className="collapse navbar-collapse" id="mainNavbar">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <NavLink className="nav-link" to="/">
                Accueil
              </NavLink>
            </li>
            {isAuthenticated && (
              <>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/zones">
                    Zones
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/profil">
                    Mon Profil
                  </NavLink>
                </li>
              </>
            )}
            {isAuthenticated &&
              [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role) && (
                <li className="nav-item">
                  <NavLink className="nav-link" to="/gestion-espace">
                    Espace Gestion
                  </NavLink>
                </li>
              )}
          </ul>

          <div className="d-flex align-items-center gap-2">
            {isAuthenticated ? (
              <>
                <span className="badge bg-light text-success">
                  {user?.prenom} {user?.nom} ({user?.role})
                </span>
                <button
                  type="button"
                  className="btn btn-outline-light btn-sm"
                  onClick={handleLogout}
                >
                  Déconnexion
                </button>
              </>
            ) : (
              <>
                <Link className="btn btn-outline-light btn-sm" to="/login">
                  Connexion
                </Link>
                <Link className="btn btn-light text-success btn-sm fw-semibold" to="/register">
                  Inscription Citoyen
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
