import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Play,
  Truck,
  Wrench,
  XCircle,
} from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getCamionById } from '../services/camionService';
import { getMaintenances, updateMaintenance } from '../services/maintenanceService';
import EmptyState from '../components/EmptyState';

const CAMION_ETATS = {
  disponible: { label: 'Disponible', cls: 'bg-success bg-opacity-10 text-success' },
  en_tournee: { label: 'En tournée', cls: 'bg-primary bg-opacity-10 text-primary' },
  en_maintenance: { label: 'En maintenance', cls: 'bg-warning bg-opacity-10 text-warning' },
  hors_service: { label: 'Hors service', cls: 'bg-danger bg-opacity-10 text-danger' },
};

const MAINT_STATUTS = {
  planifiee: { label: 'Planifiée', cls: 'bg-info bg-opacity-10 text-info' },
  en_cours: { label: 'En cours', cls: 'bg-warning bg-opacity-10 text-warning' },
  terminee: { label: 'Terminée', cls: 'bg-success bg-opacity-10 text-success' },
  annulee: { label: 'Annulée', cls: 'bg-secondary bg-opacity-10 text-secondary' },
};

const MAINT_TYPES = {
  preventive: 'Préventive',
  corrective: 'Corrective',
  controle_technique: 'Contrôle technique',
};

const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export default function CamionDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const canManage = [ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR].includes(user?.role);

  const [camion, setCamion] = useState(null);
  const [maintenances, setMaintenances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [camRes, maintRes] = await Promise.all([
        getCamionById(id),
        getMaintenances({ camionId: id, limit: 100 }),
      ]);
      setCamion(camRes.data?.camion || null);
      setMaintenances(maintRes.data?.maintenances || []);
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (maintenanceId, nextStatut) => {
    setUpdatingId(maintenanceId);
    try {
      await updateMaintenance(maintenanceId, { statut: nextStatut });
      showSuccess(`Statut de maintenance mis à jour (${MAINT_STATUTS[nextStatut]?.label}).`);
      await loadData();
    } catch (err) {
      showError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="eco-card p-5 text-center">
        <div className="spinner-border text-success spinner-border-sm me-2" />
        <span className="text-muted small">Chargement de la fiche camion...</span>
      </div>
    );
  }

  if (!camion) {
    return (
      <EmptyState
        icon={Truck}
        title="Camion introuvable"
        description="Ce véhicule n'existe pas ou a été supprimé."
        action={
          <Link to="/camions" className="btn btn-eco-outline btn-sm">
            Retour aux camions
          </Link>
        }
      />
    );
  }

  const etatBadge = CAMION_ETATS[camion.etat] || CAMION_ETATS.disponible;
  const info = camion.informationsTechniques || {};

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <Link to="/camions" className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1">
          <ArrowLeft size={15} />
          Retour à la flotte
        </Link>
        {canManage && (
          <Link to={`/maintenances?camionId=${camion._id}`} className="btn btn-eco btn-sm d-inline-flex align-items-center gap-1">
            <Wrench size={15} />
            Planifier une maintenance
          </Link>
        )}
      </div>

      <div className="eco-card p-4">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
          <div>
            <div className="text-muted small">Véhicule municipal</div>
            <h2 className="h4 fw-bold mb-1">{camion.immatriculation}</h2>
            <div className="text-muted small">
              {[info.marque, info.modele, info.annee].filter(Boolean).join(' • ') ||
                'Détails techniques non renseignés'}
            </div>
          </div>
          <span className={`badge rounded-pill px-3 py-2 ${etatBadge.cls}`}>
            {etatBadge.label}
          </span>
        </div>

        <div className="row g-3 pt-3 border-top">
          <div className="col-sm-3">
            <div className="text-muted small">Capacité maximale</div>
            <div className="fw-bold">{Number(camion.capaciteKg).toLocaleString('fr-FR')} kg</div>
          </div>
          <div className="col-sm-3">
            <div className="text-muted small">Kilométrage</div>
            <div className="fw-bold">{Number(camion.kilometrage || 0).toLocaleString('fr-FR')} km</div>
          </div>
          <div className="col-sm-3">
            <div className="text-muted small">Carburant</div>
            <div className="fw-bold">{info.carburant || '—'}</div>
          </div>
          <div className="col-sm-3">
            <div className="text-muted small">Maintenances enregistrées</div>
            <div className="fw-bold">{maintenances.length}</div>
          </div>
        </div>
      </div>

      <div className="eco-card overflow-hidden">
        <div className="p-3 bg-white border-bottom d-flex align-items-center justify-content-between">
          <h3 className="h6 fw-bold mb-0 d-flex align-items-center gap-2">
            <Calendar size={16} className="text-success" />
            Historique de maintenance
          </h3>
        </div>

        {maintenances.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="Aucune maintenance enregistrée"
            description="Ce camion n'a aucune opération de maintenance planifiée ou passée."
          />
        ) : (
          <div className="table-responsive">
            <table className="table eco-table table-hover mb-0">
              <thead>
                <tr>
                  <th>Type & Description</th>
                  <th>Période</th>
                  <th>Coût</th>
                  <th>Statut</th>
                  {canManage && <th className="text-end">Workflow</th>}
                </tr>
              </thead>
              <tbody>
                {maintenances.map((m) => {
                  const badge = MAINT_STATUTS[m.statut] || MAINT_STATUTS.planifiee;
                  return (
                    <tr key={m._id}>
                      <td>
                        <div className="fw-bold text-dark">{MAINT_TYPES[m.type] || m.type}</div>
                        <div className="text-muted small">{m.description}</div>
                      </td>
                      <td className="small">
                        <div>Début : {formatDate(m.dateDebut)}</div>
                        <div className="text-muted">
                          Fin prévue : {formatDate(m.dateFinPrevue)}
                          {m.dateFinReelle ? ` • Réelle : ${formatDate(m.dateFinReelle)}` : ''}
                        </div>
                      </td>
                      <td className="small fw-semibold">
                        {Number(m.cout || 0).toLocaleString('fr-FR')} DT
                      </td>
                      <td>
                        <span className={`badge rounded-pill px-3 ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      {canManage && (
                        <td className="text-end">
                          <div className="btn-group btn-group-sm">
                            {m.statut === 'planifiee' && (
                              <button
                                type="button"
                                className="btn btn-outline-warning"
                                disabled={updatingId === m._id}
                                onClick={() => handleStatusChange(m._id, 'en_cours')}
                                title="Démarrer la maintenance"
                              >
                                <Play size={13} />
                              </button>
                            )}
                            {(m.statut === 'planifiee' || m.statut === 'en_cours') && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-outline-success"
                                  disabled={updatingId === m._id}
                                  onClick={() => handleStatusChange(m._id, 'terminee')}
                                  title="Marquer terminée"
                                >
                                  <CheckCircle2 size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline-secondary"
                                  disabled={updatingId === m._id}
                                  onClick={() => handleStatusChange(m._id, 'annulee')}
                                  title="Annuler"
                                >
                                  <XCircle size={13} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
