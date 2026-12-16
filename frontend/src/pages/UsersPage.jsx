import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Plus,
  Search,
  Shield,
  UserCheck,
  Users,
} from 'lucide-react';
import { ROLES, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createInternalUser,
  getUsers,
  updateUser,
  updateUserRole,
  updateUserStatus,
} from '../services/userService';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import LoadingSkeleton from '../components/LoadingSkeleton';

const INITIAL_CREATE = {
  nom: '',
  prenom: '',
  email: '',
  motDePasse: '',
  role: ROLES.AGENT_COLLECTE,
  telephone: '',
  adresse: '',
  matricule: '',
};

const ROLE_OPTIONS = [
  { value: ROLES.CITOYEN, label: 'Citoyen' },
  { value: ROLES.AGENT_COLLECTE, label: 'Agent de collecte' },
  { value: ROLES.SUPERVISEUR, label: 'Superviseur' },
  { value: ROLES.ADMINISTRATEUR, label: 'Administrateur' },
];

const INTERNAL_ROLE_OPTIONS = ROLE_OPTIONS.filter((r) => r.value !== ROLES.CITOYEN);

const STATUT_BADGES = {
  ACTIF: { label: 'Actif', cls: 'bg-success bg-opacity-10 text-success' },
  INACTIF: { label: 'Inactif', cls: 'bg-secondary bg-opacity-10 text-secondary' },
  SUSPENDU: { label: 'Suspendu', cls: 'bg-danger bg-opacity-10 text-danger' },
};

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { showSuccess, showError } = useToast();

  const [users, setUsers] = useState([]);
  const [allUsersForStats, setAllUsersForStats] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statutFilter, setStatutFilter] = useState('');
  const [page, setPage] = useState(1);

  const [form, setForm] = useState(INITIAL_CREATE);
  const [editingUser, setEditingUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadStats = useCallback(async () => {
    try {
      const res = await getUsers({ limit: 100 });
      setAllUsersForStats(res.data?.users || []);
    } catch {
      // handled in loadUsers
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getUsers({
        search,
        role: roleFilter,
        statut: statutFilter,
        page,
        limit: 10,
      });
      setUsers(res.data?.users || []);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statutFilter, page, showError]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const stats = useMemo(() => {
    return {
      total: allUsersForStats.length,
      actifs: allUsersForStats.filter((u) => u.statut === 'ACTIF').length,
      agents: allUsersForStats.filter((u) => u.role === ROLES.AGENT_COLLECTE).length,
      managers: allUsersForStats.filter(
        (u) => u.role === ROLES.SUPERVISEUR || u.role === ROLES.ADMINISTRATEUR
      ).length,
    };
  }, [allUsersForStats]);

  const resetForm = () => {
    setForm(INITIAL_CREATE);
    setEditingUser(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingUser) {
        const uid = editingUser.id || editingUser._id;
        await updateUser(uid, {
          nom: form.nom.trim(),
          prenom: form.prenom.trim(),
          telephone: form.telephone.trim(),
          adresse: form.adresse.trim(),
          ...(editingUser.role === ROLES.AGENT_COLLECTE
            ? { profilAgent: { matricule: form.matricule.trim() } }
            : {}),
        });
        showSuccess('Profil utilisateur mis à jour.');
      } else {
        if (form.motDePasse.length < 8) {
          showError('Le mot de passe doit contenir au moins 8 caractères.');
          setSubmitting(false);
          return;
        }
        await createInternalUser({
          nom: form.nom.trim(),
          prenom: form.prenom.trim(),
          email: form.email.trim(),
          motDePasse: form.motDePasse,
          role: form.role,
          telephone: form.telephone.trim(),
          adresse: form.adresse.trim(),
          ...(form.role === ROLES.AGENT_COLLECTE && form.matricule.trim()
            ? { profilAgent: { matricule: form.matricule.trim(), disponible: true } }
            : {}),
        });
        showSuccess(`Compte interne (${form.role}) créé avec succès.`);
      }
      resetForm();
      await Promise.all([loadUsers(), loadStats()]);
    } catch (err) {
      showError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (u) => {
    setEditingUser(u);
    setForm({
      nom: u.nom || '',
      prenom: u.prenom || '',
      email: u.email || '',
      motDePasse: '',
      role: u.role || ROLES.AGENT_COLLECTE,
      telephone: u.telephone || '',
      adresse: u.adresse || '',
      matricule: u.profilAgent?.matricule || '',
    });
  };

  const handleStatusChange = async (u, nextStatut) => {
    const uid = u.id || u._id;
    setBusyId(uid);
    try {
      await updateUserStatus(uid, nextStatut);
      showSuccess(`Statut de ${u.prenom} ${u.nom} mis à jour (${nextStatut}).`);
      await Promise.all([loadUsers(), loadStats()]);
    } catch (err) {
      showError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleChange = async (u, nextRole) => {
    const uid = u.id || u._id;
    setBusyId(uid);
    try {
      await updateUserRole(uid, nextRole);
      showSuccess(`Rôle de ${u.prenom} ${u.nom} mis à jour (${nextRole}).`);
      await Promise.all([loadUsers(), loadStats()]);
    } catch (err) {
      showError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Total utilisateurs"
            value={stats.total}
            subtitle="Tous rôles confondus"
            icon={Users}
            tone="forest"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Comptes actifs"
            value={stats.actifs}
            subtitle="Autorisés à se connecter"
            icon={CheckCircle2}
            tone="success"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Agents de collecte"
            value={stats.agents}
            subtitle="Équipes terrain"
            icon={UserCheck}
            tone="info"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            title="Superviseurs & Admins"
            value={stats.managers}
            subtitle="Pilotage & administration"
            icon={Shield}
            tone="warning"
          />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="eco-card p-4">
            <div className="d-flex align-items-center gap-2 mb-3">
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{ width: 34, height: 34, backgroundColor: '#f0fdf4', color: '#16a34a' }}
              >
                {editingUser ? <Edit3 size={16} /> : <Plus size={16} />}
              </div>
              <h2 className="h6 fw-bold mb-0">
                {editingUser ? 'Modifier le compte' : 'Créer un compte interne'}
              </h2>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="row g-2 mb-3">
                <div className="col-6">
                  <label htmlFor="uPrenom" className="form-label small fw-semibold">
                    Prénom *
                  </label>
                  <input
                    id="uPrenom"
                    type="text"
                    className="form-control"
                    value={form.prenom}
                    onChange={(e) => setForm((p) => ({ ...p, prenom: e.target.value }))}
                    minLength={2}
                    required
                  />
                </div>
                <div className="col-6">
                  <label htmlFor="uNom" className="form-label small fw-semibold">
                    Nom *
                  </label>
                  <input
                    id="uNom"
                    type="text"
                    className="form-control"
                    value={form.nom}
                    onChange={(e) => setForm((p) => ({ ...p, nom: e.target.value }))}
                    minLength={2}
                    required
                  />
                </div>
              </div>

              {!editingUser && (
                <>
                  <div className="mb-3">
                    <label htmlFor="uEmail" className="form-label small fw-semibold">
                      Email professionnel *
                    </label>
                    <input
                      id="uEmail"
                      type="email"
                      className="form-control"
                      placeholder="agent@municipalite.tn"
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="uPwd" className="form-label small fw-semibold">
                      Mot de passe temporaire *
                    </label>
                    <input
                      id="uPwd"
                      type="password"
                      className="form-control"
                      placeholder="Minimum 8 caractères"
                      value={form.motDePasse}
                      onChange={(e) => setForm((p) => ({ ...p, motDePasse: e.target.value }))}
                      minLength={8}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="uRole" className="form-label small fw-semibold">
                      Rôle interne *
                    </label>
                    <select
                      id="uRole"
                      className="form-select"
                      value={form.role}
                      onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                    >
                      {INTERNAL_ROLE_OPTIONS.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {(form.role === ROLES.AGENT_COLLECTE ||
                editingUser?.role === ROLES.AGENT_COLLECTE) && (
                <div className="mb-3">
                  <label htmlFor="uMat" className="form-label small fw-semibold">
                    Matricule agent
                  </label>
                  <input
                    id="uMat"
                    type="text"
                    className="form-control"
                    placeholder="AGT-003"
                    value={form.matricule}
                    onChange={(e) => setForm((p) => ({ ...p, matricule: e.target.value }))}
                  />
                </div>
              )}

              <div className="mb-3">
                <label htmlFor="uTel" className="form-label small fw-semibold">
                  Téléphone
                </label>
                <input
                  id="uTel"
                  type="text"
                  className="form-control"
                  value={form.telephone}
                  onChange={(e) => setForm((p) => ({ ...p, telephone: e.target.value }))}
                />
              </div>

              <div className="mb-4">
                <label htmlFor="uAdr" className="form-label small fw-semibold">
                  Adresse
                </label>
                <input
                  id="uAdr"
                  type="text"
                  className="form-control"
                  value={form.adresse}
                  onChange={(e) => setForm((p) => ({ ...p, adresse: e.target.value }))}
                />
              </div>

              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-eco flex-grow-1" disabled={submitting}>
                  {submitting
                    ? 'Enregistrement...'
                    : editingUser
                      ? 'Mettre à jour'
                      : 'Créer le compte'}
                </button>
                {editingUser && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={resetForm}
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="eco-card overflow-hidden">
            <div className="p-3 bg-white border-bottom">
              <div className="row g-2">
                <div className="col-md-5">
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <Search size={15} />
                    </span>
                    <input
                      type="search"
                      className="form-control border-start-0"
                      placeholder="Rechercher nom, prénom, email..."
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                    />
                  </div>
                </div>
                <div className="col-6 col-md-4">
                  <select
                    className="form-select form-select-sm"
                    value={roleFilter}
                    onChange={(e) => {
                      setRoleFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Tous les rôles</option>
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-6 col-md-3">
                  <select
                    className="form-select form-select-sm"
                    value={statutFilter}
                    onChange={(e) => {
                      setStatutFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">Tous statuts</option>
                    <option value="ACTIF">Actif</option>
                    <option value="INACTIF">Inactif</option>
                    <option value="SUSPENDU">Suspendu</option>
                  </select>
                </div>
              </div>
            </div>

            {loading ? (
              <LoadingSkeleton rows={4} />
            ) : users.length === 0 ? (
              <EmptyState
                icon={Users}
                title="Aucun utilisateur trouvé"
                description="Modifiez vos filtres ou créez un nouveau compte interne."
              />
            ) : (
              <div className="table-responsive">
                <table className="table eco-table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Utilisateur</th>
                      <th>Rôle</th>
                      <th>Statut</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const uid = u.id || u._id;
                      const isSelf = uid === (currentUser?.id || currentUser?._id);
                      const badge = STATUT_BADGES[u.statut] || STATUT_BADGES.ACTIF;
                      return (
                        <tr key={uid}>
                          <td>
                            <div className="fw-bold text-dark">
                              {u.prenom} {u.nom}{' '}
                              {isSelf && (
                                <span className="badge bg-light text-muted border ms-1">Vous</span>
                              )}
                            </div>
                            <div className="text-muted small">{u.email}</div>
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm"
                              style={{ minWidth: 145 }}
                              value={u.role}
                              disabled={isSelf || busyId === uid}
                              onChange={(e) => handleRoleChange(u, e.target.value)}
                              aria-label={`Rôle de ${u.prenom} ${u.nom}`}
                            >
                              {ROLE_OPTIONS.map((r) => (
                                <option key={r.value} value={r.value}>
                                  {r.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <select
                              className={`form-select form-select-sm fw-semibold ${badge.cls}`}
                              style={{ minWidth: 115 }}
                              value={u.statut}
                              disabled={isSelf || busyId === uid}
                              onChange={(e) => handleStatusChange(u, e.target.value)}
                              aria-label={`Statut de ${u.prenom} ${u.nom}`}
                            >
                              <option value="ACTIF">Actif</option>
                              <option value="INACTIF">Inactif</option>
                              <option value="SUSPENDU">Suspendu</option>
                            </select>
                          </td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm d-inline-flex align-items-center"
                              onClick={() => handleEditClick(u)}
                              title="Modifier les informations"
                            >
                              <Edit3 size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={setPage}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
