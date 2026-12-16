import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Eye,
  EyeOff,
  Lock,
  Save,
  Shield,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  changeMyPassword,
  deleteMyAvatar,
  getMyProfile,
  updateMyProfile,
  uploadMyAvatar,
} from '../services/userService';
import UserAvatar from '../components/UserAvatar';

const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_AVATAR_MB = 2;

export default function ProfilePage() {
  const { user, updateCurrentUser } = useAuth();
  const { showSuccess, showError } = useToast();

  // Personal info state
  const [infoForm, setInfoForm] = useState({
    prenom: user?.prenom || '',
    nom: user?.nom || '',
    email: user?.email || '',
    telephone: user?.telephone || '',
    adresse: user?.adresse || '',
  });
  const [savingInfo, setSavingInfo] = useState(false);

  // Avatar upload state
  const [pendingAvatar, setPendingAvatar] = useState(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState(null);
  const [savingAvatar, setSavingAvatar] = useState(false);

  // Password form state
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    let active = true;
    getMyProfile()
      .then((res) => {
        const fresh = res.data?.user;
        if (active && fresh) {
          updateCurrentUser(fresh);
          setInfoForm({
            prenom: fresh.prenom || '',
            nom: fresh.nom || '',
            email: fresh.email || '',
            telephone: fresh.telephone || '',
            adresse: fresh.adresse || '',
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [updateCurrentUser]);

  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    };
  }, [pendingPreviewUrl]);

  const handleResetInfo = () => {
    setInfoForm({
      prenom: user?.prenom || '',
      nom: user?.nom || '',
      email: user?.email || '',
      telephone: user?.telephone || '',
      adresse: user?.adresse || '',
    });
  };

  const handleSaveInfo = async (e) => {
    e.preventDefault();
    if (infoForm.prenom.trim().length < 2 || infoForm.nom.trim().length < 2) {
      showError('Le prénom et le nom doivent contenir au moins 2 caractères.');
      return;
    }

    setSavingInfo(true);
    try {
      const res = await updateMyProfile({
        prenom: infoForm.prenom.trim(),
        nom: infoForm.nom.trim(),
        email: infoForm.email.trim(),
        telephone: infoForm.telephone.trim(),
        adresse: infoForm.adresse.trim(),
      });
      if (res.data?.user) {
        updateCurrentUser(res.data.user);
      }
      showSuccess('Vos informations personnelles ont été enregistrées.');
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingInfo(false);
    }
  };

  const handlePickAvatar = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      showError('Format non autorisé. Utilisez JPEG, PNG ou WebP.');
      return;
    }
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
      showError(`L'image est trop lourde (maximum ${MAX_AVATAR_MB} Mo).`);
      return;
    }

    if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    setPendingAvatar(file);
    setPendingPreviewUrl(URL.createObjectURL(file));
  };

  const handleCancelAvatar = () => {
    if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    setPendingAvatar(null);
    setPendingPreviewUrl(null);
  };

  const handleSaveAvatar = async () => {
    if (!pendingAvatar) return;
    setSavingAvatar(true);
    try {
      const res = await uploadMyAvatar(pendingAvatar);
      if (res.data?.user) {
        updateCurrentUser(res.data.user);
      }
      handleCancelAvatar();
      showSuccess('Photo de profil mise à jour.');
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleDeleteAvatar = async () => {
    setSavingAvatar(true);
    try {
      const res = await deleteMyAvatar();
      if (res.data?.user) {
        updateCurrentUser(res.data.user);
      }
      handleCancelAvatar();
      showSuccess('Photo de profil supprimée.');
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword.length < 8) {
      showError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmNewPassword) {
      showError('La confirmation du mot de passe ne correspond pas.');
      return;
    }

    setSavingPwd(true);
    try {
      const res = await changeMyPassword(pwdForm);
      if (res.data?.user) {
        updateCurrentUser(res.data.user, res.data.token || null);
      }
      setPwdForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      showSuccess('Votre mot de passe a été modifié avec succès.');
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      {/* 1. Vue d'ensemble & Photo de profil */}
      <div className="eco-card p-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-4">
          <div className="d-flex align-items-center gap-3 flex-wrap">
            {pendingPreviewUrl ? (
              <img
                src={pendingPreviewUrl}
                alt="Aperçu de la nouvelle photo"
                className="rounded-circle border border-2 border-success"
                style={{ width: 76, height: 76, objectFit: 'cover' }}
              />
            ) : (
              <UserAvatar user={user} size={76} radius="50%" />
            )}

            <div>
              <h2 className="h4 fw-bold mb-1">
                {user?.prenom} {user?.nom}
              </h2>
              <div className="text-muted small mb-2">{user?.email}</div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <span
                  className="badge rounded-pill px-3"
                  style={{ backgroundColor: '#f0fdf4', color: '#15803d' }}
                >
                  <Shield size={12} className="me-1" />
                  {user?.roleNom || user?.role}
                </span>
                <span className="badge bg-light text-muted border rounded-pill px-3">
                  Statut : {user?.statut || 'ACTIF'}
                </span>
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {pendingAvatar ? (
              <>
                <button
                  type="button"
                  className="btn btn-eco btn-sm d-inline-flex align-items-center gap-1"
                  disabled={savingAvatar}
                  onClick={handleSaveAvatar}
                >
                  <Check size={15} />
                  {savingAvatar ? 'Envoi...' : 'Enregistrer la photo'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                  disabled={savingAvatar}
                  onClick={handleCancelAvatar}
                >
                  <X size={15} />
                  Annuler
                </button>
              </>
            ) : (
              <>
                <label className="btn btn-eco-outline btn-sm d-inline-flex align-items-center gap-1 mb-0">
                  <Camera size={15} />
                  <span>{user?.hasAvatar ? 'Changer la photo' : 'Ajouter une photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="d-none"
                    onChange={handlePickAvatar}
                  />
                </label>
                {user?.hasAvatar && (
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                    disabled={savingAvatar}
                    onClick={handleDeleteAvatar}
                  >
                    <Trash2 size={14} />
                    Supprimer
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        <div className="text-muted mt-2" style={{ fontSize: '0.74rem' }}>
          Formats acceptés : JPEG, PNG, WebP (2 Mo max). Votre photo s’affiche dans l’en-tête et la barre latérale.
        </div>
      </div>

      <div className="row g-4">
        {/* 2. Informations personnelles */}
        <div className="col-lg-7">
          <div className="eco-card p-4 h-100">
            <div className="d-flex align-items-center gap-2 mb-3">
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{ width: 34, height: 34, backgroundColor: '#f0fdf4', color: '#16a34a' }}
              >
                <User size={16} />
              </div>
              <h3 className="h6 fw-bold mb-0">Informations personnelles</h3>
            </div>

            <form onSubmit={handleSaveInfo}>
              <div className="row g-3 mb-3">
                <div className="col-sm-6">
                  <label htmlFor="profPrenom" className="form-label small fw-semibold">
                    Prénom *
                  </label>
                  <input
                    id="profPrenom"
                    type="text"
                    className="form-control"
                    value={infoForm.prenom}
                    onChange={(e) => setInfoForm((p) => ({ ...p, prenom: e.target.value }))}
                    minLength={2}
                    maxLength={80}
                    required
                  />
                </div>
                <div className="col-sm-6">
                  <label htmlFor="profNom" className="form-label small fw-semibold">
                    Nom *
                  </label>
                  <input
                    id="profNom"
                    type="text"
                    className="form-control"
                    value={infoForm.nom}
                    onChange={(e) => setInfoForm((p) => ({ ...p, nom: e.target.value }))}
                    minLength={2}
                    maxLength={80}
                    required
                  />
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-sm-6">
                  <label htmlFor="profEmail" className="form-label small fw-semibold">
                    Adresse email *
                  </label>
                  <input
                    id="profEmail"
                    type="email"
                    className="form-control"
                    value={infoForm.email}
                    onChange={(e) => setInfoForm((p) => ({ ...p, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="col-sm-6">
                  <label htmlFor="profTel" className="form-label small fw-semibold">
                    Téléphone
                  </label>
                  <input
                    id="profTel"
                    type="text"
                    className="form-control"
                    placeholder="+216 ..."
                    value={infoForm.telephone}
                    onChange={(e) => setInfoForm((p) => ({ ...p, telephone: e.target.value }))}
                  />
                </div>
              </div>

              <div className="mb-4">
                <label htmlFor="profAdr" className="form-label small fw-semibold">
                  Adresse
                </label>
                <input
                  id="profAdr"
                  type="text"
                  className="form-control"
                  value={infoForm.adresse}
                  onChange={(e) => setInfoForm((p) => ({ ...p, adresse: e.target.value }))}
                />
              </div>

              <div className="d-flex gap-2">
                <button
                  type="submit"
                  className="btn btn-eco d-inline-flex align-items-center gap-2"
                  disabled={savingInfo}
                >
                  <Save size={15} />
                  {savingInfo ? 'Enregistrement...' : 'Enregistrer les modifications'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={handleResetInfo}
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* 3. Sécurité du compte : Changement de mot de passe */}
        <div className="col-lg-5">
          <div className="eco-card p-4 h-100">
            <div className="d-flex align-items-center gap-2 mb-3">
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{ width: 34, height: 34, backgroundColor: '#fef3c7', color: '#d97706' }}
              >
                <Lock size={16} />
              </div>
              <h3 className="h6 fw-bold mb-0">Sécurité du compte</h3>
            </div>

            <form onSubmit={handleChangePassword}>
              <div className="mb-3">
                <label htmlFor="pwdCurrent" className="form-label small fw-semibold">
                  Mot de passe actuel *
                </label>
                <div className="input-group">
                  <input
                    id="pwdCurrent"
                    type={showCurrent ? 'text' : 'password'}
                    className="form-control"
                    value={pwdForm.currentPassword}
                    onChange={(e) =>
                      setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))
                    }
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowCurrent((v) => !v)}
                    aria-label="Afficher/masquer"
                  >
                    {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="pwdNew" className="form-label small fw-semibold">
                  Nouveau mot de passe *
                </label>
                <div className="input-group">
                  <input
                    id="pwdNew"
                    type={showNew ? 'text' : 'password'}
                    className="form-control"
                    placeholder="Minimum 8 caractères"
                    value={pwdForm.newPassword}
                    onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowNew((v) => !v)}
                    aria-label="Afficher/masquer"
                  >
                    {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div className="mb-4">
                <label htmlFor="pwdConfirm" className="form-label small fw-semibold">
                  Confirmer le nouveau mot de passe *
                </label>
                <div className="input-group">
                  <input
                    id="pwdConfirm"
                    type={showConfirm ? 'text' : 'password'}
                    className="form-control"
                    value={pwdForm.confirmNewPassword}
                    onChange={(e) =>
                      setPwdForm((p) => ({ ...p, confirmNewPassword: e.target.value }))
                    }
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label="Afficher/masquer"
                  >
                    {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn-eco w-100" disabled={savingPwd}>
                {savingPwd ? 'Modification...' : 'Mettre à jour le mot de passe'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
