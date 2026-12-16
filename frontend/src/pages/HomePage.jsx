import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Database,
  Map as MapIcon,
  MapPin,
  MapPinned,
  Play,
  Route as RouteIcon,
  ShieldCheck,
  Trash2,
  Truck,
  UserCircle,
  Users,
} from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';
import { checkHealth } from '../services/authService';
import { getZones } from '../services/zoneService';
import { getPointsCollecte } from '../services/pointCollecteService';
import { getBacs } from '../services/bacService';
import { getCamions } from '../services/camionService';
import { getTournees } from '../services/tourneeService';
import { getUsers } from '../services/userService';
import StatCard from '../components/StatCard';
import EcoMap from '../components/EcoMap';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function HomePage() {
  const { user } = useAuth();
  const role = user?.role;

  const isAdmin = role === ROLES.ADMINISTRATEUR;
  const isSupervisor = role === ROLES.SUPERVISEUR;
  const isAgent = role === ROLES.AGENT_COLLECTE;
  const isCitizen = role === ROLES.CITOYEN;

  const [loading, setLoading] = useState(true);
  const [zones, setZones] = useState([]);
  const [points, setPoints] = useState([]);
  const [bacs, setBacs] = useState([]);
  const [camions, setCamions] = useState([]);
  const [tournees, setTournees] = useState([]);
  const [usersCount, setUsersCount] = useState(0);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      setLoading(true);
      try {
        if (isCitizen) {
          const [zRes, pRes, bRes] = await Promise.all([
            getZones({ limit: 100 }),
            getPointsCollecte({ limit: 100 }),
            getBacs({ limit: 100 }),
          ]);
          if (!active) return;
          setZones(zRes.data?.zones || []);
          setPoints(pRes.data?.points || []);
          setBacs(bRes.data?.bacs || []);
        } else if (isAgent) {
          const tRes = await getTournees({ limit: 100 });
          if (!active) return;
          setTournees(tRes.data?.tournees || []);
        } else {
          const reqs = [
            getZones({ limit: 100 }),
            getPointsCollecte({ limit: 100 }),
            getBacs({ limit: 100 }),
            getCamions({ limit: 100 }),
            getTournees({ limit: 100 }),
          ];
          if (isAdmin) {
            reqs.push(getUsers({ limit: 1 }));
            reqs.push(checkHealth());
          }
          const [zRes, pRes, bRes, cRes, tRes, uRes, hRes] = await Promise.all(reqs);
          if (!active) return;
          setZones(zRes.data?.zones || []);
          setPoints(pRes.data?.points || []);
          setBacs(bRes.data?.bacs || []);
          setCamions(cRes.data?.camions || []);
          setTournees(tRes.data?.tournees || []);
          if (uRes) setUsersCount(uRes.pagination?.total || 0);
          if (hRes) setHealth(hRes.data || null);
        }
      } catch {
        // Silent fallback to empty states
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, [isCitizen, isAgent, isAdmin]);

  const bacsByPoint = useMemo(() => {
    const map = {};
    bacs.forEach((b) => {
      const ptId = b.pointCollecteId?._id || b.pointCollecteId;
      if (!ptId) return;
      if (!map[ptId]) map[ptId] = [];
      map[ptId].push(b);
    });
    return map;
  }, [bacs]);

  const criticalBacs = useMemo(
    () =>
      bacs
        .filter((b) => b.niveauRemplissage >= 80 || b.etat !== 'operationnel')
        .sort((a, b) => b.niveauRemplissage - a.niveauRemplissage),
    [bacs]
  );

  if (loading) {
    return (
      <div className="eco-card p-3">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  /* ==================== CITOYEN DASHBOARD ==================== */
  if (isCitizen) {
    return (
      <div className="d-flex flex-column gap-4">
        <div className="eco-card p-4 p-md-5 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <span className="badge rounded-pill mb-2" style={{ backgroundColor: '#f0fdf4', color: '#15803d' }}>
              Espace Citoyen EcoVille
            </span>
            <h2 className="h4 fw-bold mb-1">Bonjour {user?.prenom} 👋</h2>
            <p className="text-muted small mb-0">
              Consultez les zones couvertes, localisez les points de collecte proches de chez vous et vérifiez la disponibilité des bacs.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <Link to="/cartographie" className="btn btn-eco d-inline-flex align-items-center gap-2">
              <MapIcon size={16} />
              Carte des points de collecte
            </Link>
            <Link to="/profil" className="btn btn-outline-secondary d-inline-flex align-items-center gap-2">
              <UserCircle size={16} />
              Mon profil
            </Link>
          </div>
        </div>

        <div className="row g-3">
          <div className="col-sm-4">
            <StatCard
              title="Zones couvertes"
              value={zones.filter((z) => z.actif).length}
              subtitle="Secteurs municipaux actifs"
              icon={MapPin}
              tone="forest"
            />
          </div>
          <div className="col-sm-4">
            <StatCard
              title="Points de collecte"
              value={points.filter((p) => p.statut === 'actif').length}
              subtitle={`${points.length} point(s) référencé(s)`}
              icon={MapPinned}
              tone="success"
            />
          </div>
          <div className="col-sm-4">
            <StatCard
              title="Bacs disponibles"
              value={bacs.filter((b) => b.disponible && b.etat === 'operationnel').length}
              subtitle={`Sur ${bacs.length} bac(s) installés`}
              icon={Trash2}
              tone="info"
            />
          </div>
        </div>

        <div className="eco-card p-3">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h3 className="h6 fw-bold mb-0">Aperçu de la carte des points de collecte</h3>
            <Link to="/cartographie" className="btn btn-link btn-sm text-success text-decoration-none fw-semibold">
              Ouvrir en plein écran →
            </Link>
          </div>
          <EcoMap zones={zones} points={points} bacsByPoint={bacsByPoint} />
        </div>
      </div>
    );
  }

  /* ==================== AGENT_COLLECTE DASHBOARD ==================== */
  if (isAgent) {
    const enCours = tournees.filter((t) => t.statut === 'en_cours');
    const planifiees = tournees.filter((t) => t.statut === 'planifiee');
    const terminees = tournees.filter((t) => t.statut === 'terminee');
    const nextTour = enCours[0] || planifiees[0] || null;

    return (
      <div className="d-flex flex-column gap-4">
        <div className="eco-card p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <span className="badge rounded-pill mb-2" style={{ backgroundColor: '#f0fdf4', color: '#15803d' }}>
                Espace Agent de Collecte
              </span>
              <h2 className="h4 fw-bold mb-1">Bonjour {user?.prenom}</h2>
              <p className="text-muted small mb-0">
                Consultez vos tournées affectées et validez chaque point de collecte sur le terrain.
              </p>
            </div>
            <Link to="/mes-tournees" className="btn btn-eco btn-lg d-inline-flex align-items-center gap-2">
              <ClipboardList size={18} />
              Mes tournées
            </Link>
          </div>
        </div>

        <div className="row g-3">
          <div className="col-sm-4">
            <StatCard
              title="Tournées en cours"
              value={enCours.length}
              subtitle="Collecte active"
              icon={Play}
              tone="warning"
            />
          </div>
          <div className="col-sm-4">
            <StatCard
              title="Tournées planifiées"
              value={planifiees.length}
              subtitle="Prêtes au démarrage"
              icon={RouteIcon}
              tone="info"
            />
          </div>
          <div className="col-sm-4">
            <StatCard
              title="Tournées terminées"
              value={terminees.length}
              subtitle="Historique complété"
              icon={CheckCircle2}
              tone="success"
            />
          </div>
        </div>

        {nextTour ? (
          <div className="eco-card p-4 border-success">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <div className="text-success small fw-bold text-uppercase mb-1">
                  {nextTour.statut === 'en_cours' ? 'Tournée en cours' : 'Prochaine tournée affectée'}
                </div>
                <h3 className="h5 fw-bold mb-1">{nextTour.code}</h3>
                <div className="text-muted small">
                  Zone : <strong>{nextTour.zoneId?.nom || '—'}</strong> • Camion :{' '}
                  <strong>{nextTour.camionId?.immatriculation || '—'}</strong> •{' '}
                  {(nextTour.etapes || []).length} étape(s)
                </div>
              </div>
              <Link
                to={`/tournees/${nextTour._id}`}
                className="btn btn-eco btn-lg d-inline-flex align-items-center gap-2"
              >
                {nextTour.statut === 'en_cours' ? 'Poursuivre la collecte' : 'Ouvrir & démarrer'}
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="eco-card p-4 text-center text-muted small">
            Aucune tournée planifiée ou en cours ne vous est affectée pour le moment.
          </div>
        )}
      </div>
    );
  }

  /* ==================== SUPERVISEUR & ADMINISTRATEUR DASHBOARD ==================== */
  const availableTrucks = camions.filter((c) => c.etat === 'disponible').length;
  const activeTours = tournees.filter(
    (t) => t.statut === 'planifiee' || t.statut === 'en_cours'
  );

  return (
    <div className="d-flex flex-column gap-4">
      <div className="eco-card p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <span className="badge rounded-pill mb-2" style={{ backgroundColor: '#f0fdf4', color: '#15803d' }}>
            {isAdmin ? 'Vue Générale Administrateur' : 'Centre de Pilotage Superviseur'}
          </span>
          <h2 className="h4 fw-bold mb-1">Bonjour {user?.prenom} {user?.nom}</h2>
          <p className="text-muted small mb-0">
            Synthèse en temps réel des données opérationnelles issues de MongoDB.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/tournees/nouvelle" className="btn btn-eco d-inline-flex align-items-center gap-2">
            <RouteIcon size={16} />
            Planifier une tournée
          </Link>
          {isAdmin && (
            <Link to="/utilisateurs" className="btn btn-outline-secondary d-inline-flex align-items-center gap-2">
              <Users size={16} />
              Gérer les utilisateurs
            </Link>
          )}
        </div>
      </div>

      <div className="row g-3">
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Bacs critiques"
            value={criticalBacs.length}
            subtitle={`Sur ${bacs.length} bacs (≥ 80% ou incident)`}
            icon={AlertTriangle}
            tone={criticalBacs.length > 0 ? 'danger' : 'success'}
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Tournées actives"
            value={activeTours.length}
            subtitle={`${tournees.length} tournée(s) au total`}
            icon={RouteIcon}
            tone="info"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Camions disponibles"
            value={availableTrucks}
            subtitle={`Sur ${camions.length} véhicule(s)`}
            icon={Truck}
            tone="success"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          {isAdmin ? (
            <StatCard
              title="Utilisateurs"
              value={usersCount}
              subtitle="Comptes enregistrés"
              icon={Users}
              tone="forest"
            />
          ) : (
            <StatCard
              title="Points de collecte"
              value={points.length}
              subtitle={`Répartis sur ${zones.length} zone(s)`}
              icon={MapPinned}
              tone="forest"
            />
          )}
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="eco-card overflow-hidden h-100">
            <div className="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
              <h3 className="h6 fw-bold mb-0">Bacs à surveiller ({criticalBacs.length})</h3>
              <Link to="/bacs" className="small text-success text-decoration-none fw-semibold">
                Voir tous →
              </Link>
            </div>
            {criticalBacs.length === 0 ? (
              <div className="p-4 text-center text-muted small">
                Aucun bac critique actuellement.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table eco-table mb-0">
                  <thead>
                    <tr>
                      <th>Bac</th>
                      <th>Point</th>
                      <th>Remplissage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {criticalBacs.slice(0, 5).map((b) => (
                      <tr key={b._id}>
                        <td className="fw-bold small">{b.code}</td>
                        <td className="small text-muted">{b.pointCollecteId?.nom || '—'}</td>
                        <td style={{ minWidth: 120 }}>
                          <div className="d-flex align-items-center gap-2">
                            <div className="progress flex-grow-1" style={{ height: 6 }}>
                              <div
                                className={`progress-bar ${b.niveauRemplissage >= 80 ? 'bg-danger' : 'bg-warning'}`}
                                style={{ width: `${b.niveauRemplissage}%` }}
                              />
                            </div>
                            <span className="small fw-bold">{b.niveauRemplissage}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="eco-card overflow-hidden h-100">
            <div className="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
              <h3 className="h6 fw-bold mb-0">Tournées récentes ({tournees.length})</h3>
              <Link to="/tournees" className="small text-success text-decoration-none fw-semibold">
                Planification →
              </Link>
            </div>
            {tournees.length === 0 ? (
              <div className="p-4 text-center text-muted small">
                Aucune tournée enregistrée.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table eco-table mb-0">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Camion</th>
                      <th>Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tournees.slice(0, 5).map((t) => (
                      <tr key={t._id}>
                        <td className="small fw-bold">
                          <Link to={`/tournees/${t._id}`} className="text-decoration-none text-dark">
                            {t.code}
                          </Link>
                        </td>
                        <td className="small text-muted">{t.camionId?.immatriculation || '—'}</td>
                        <td>
                          <span className="badge rounded-pill bg-light text-dark border">
                            {t.statut}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {isAdmin && health && (
        <div className="row g-3">
          <div className="col-md-4">
            <StatCard
              title="Serveur API Express"
              value="Opérationnel"
              subtitle={`Uptime : ${health.uptimeSeconds}s`}
              icon={Activity}
              tone="success"
            />
          </div>
          <div className="col-md-4">
            <StatCard
              title="Base MongoDB"
              value={health.database?.state === 'connected' ? 'Connectée' : 'Indisponible'}
              subtitle={`Base : ${health.database?.name || '—'}`}
              icon={Database}
              tone="forest"
            />
          </div>
          <div className="col-md-4">
            <StatCard
              title="Sécurité RBAC"
              value="Active"
              subtitle="JWT + bcrypt + 4 rôles"
              icon={ShieldCheck}
              tone="info"
            />
          </div>
        </div>
      )}
    </div>
  );
}
