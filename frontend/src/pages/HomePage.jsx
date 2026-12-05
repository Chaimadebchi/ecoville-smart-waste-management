import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Database,
  Leaf,
  MapPin,
  ShieldCheck,
  UserCircle,
} from 'lucide-react';
import { checkHealth } from '../services/authService';
import { ROLES, useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState('');

  useEffect(() => {
    checkHealth()
      .then((res) => setHealth(res.data))
      .catch((err) => setHealthError(err.message));
  }, []);

  const isManager = [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);

  return (
    <div className="d-flex flex-column gap-4">
      {/* Bannière d'accueil EcoVille */}
      <div
        className="eco-card p-4 p-md-5 text-white border-0"
        style={{
          background: 'linear-gradient(135deg, #14532d 0%, #065f46 60%, #10b981 100%)',
        }}
      >
        <div className="row align-items-center g-4">
          <div className="col-lg-8">
            <div className="d-inline-flex align-items-center gap-2 badge bg-white bg-opacity-10 text-white px-3 py-2 rounded-pill mb-3">
              <Leaf size={14} />
              EcoVille – Smart Urban Waste Management
            </div>
            <h1 className="h2 fw-bold mb-2">
              {isAuthenticated
                ? `Bonjour ${user?.prenom}, bienvenue sur EcoVille`
                : 'Gestion intelligente de la collecte des déchets'}
            </h1>
            <p className="text-white-50 mb-4">
              Centralisez les zones municipales, points de collecte, tournées, capteurs de
              remplissage et réclamations citoyennes dans une plateforme moderne et sécurisée.
            </p>

            {isAuthenticated ? (
              <div className="d-flex flex-wrap gap-2">
                <Link
                  to="/zones"
                  className="btn btn-light text-success fw-semibold d-inline-flex align-items-center gap-2"
                >
                  <MapPin size={16} />
                  Gérer les zones
                  <ArrowRight size={15} />
                </Link>
                <Link to="/profil" className="btn btn-outline-light d-inline-flex align-items-center gap-2">
                  <UserCircle size={16} />
                  Mon profil
                </Link>
              </div>
            ) : (
              <div className="d-flex flex-wrap gap-2">
                <Link to="/login" className="btn btn-light text-success fw-semibold px-4">
                  Se connecter
                </Link>
                <Link to="/register" className="btn btn-outline-light px-4">
                  Créer un compte Citoyen
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Cartes d'état système & accès rapide */}
      <div className="row g-3">
        <div className="col-md-4">
          <StatCard
            title="Serveur API Express"
            value={health ? 'Opérationnel' : healthError ? 'Hors ligne' : '...'}
            subtitle={health ? `Uptime : ${health.uptimeSeconds}s` : healthError || 'Vérification...'}
            icon={Activity}
            tone={health ? 'success' : healthError ? 'danger' : 'info'}
          />
        </div>
        <div className="col-md-4">
          <StatCard
            title="Base MongoDB"
            value={health?.database?.state === 'connected' ? 'Connectée' : 'Indisponible'}
            subtitle={
              health?.database?.name
                ? `Base : ${health.database.name} (ping ${health.database.ping})`
                : 'Connexion locale 127.0.0.1'
            }
            icon={Database}
            tone={health?.database?.ping === 'ok' ? 'forest' : 'warning'}
          />
        </div>
        <div className="col-md-4">
          <StatCard
            title="Session & Rôle"
            value={isAuthenticated ? user?.role : 'Visiteur'}
            subtitle={
              isAuthenticated
                ? isManager
                  ? 'Accès gestionnaire activé'
                  : 'Accès standard activé'
                : 'Connectez-vous pour accéder aux modules'
            }
            icon={ShieldCheck}
            tone="info"
          />
        </div>
      </div>
    </div>
  );
}
