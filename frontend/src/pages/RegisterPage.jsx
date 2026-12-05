import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Leaf,
  Lock,
  Mail,
  MapPin,
  Phone,
  Shield,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const evaluatePasswordStrength = (password) => {
  if (!password) {
    return { score: 0, label: '', color: 'secondary', percent: 0 };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const levels = [
    { label: 'Très faible', color: 'danger', percent: 20 },
    { label: 'Faible', color: 'danger', percent: 35 },
    { label: 'Moyen', color: 'warning', percent: 60 },
    { label: 'Bon', color: 'info', percent: 80 },
    { label: 'Fort', color: 'success', percent: 100 },
  ];

  return { score, ...levels[score] };
};

export default function RegisterPage() {
  const { register } = useAuth();
  const { showSuccess } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nom: '',
    prenom: '',
    email: '',
    motDePasse: '',
    confirmPassword: '',
    telephone: '',
    adresse: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(
    () => evaluatePasswordStrength(form.motDePasse),
    [form.motDePasse]
  );

  const passwordsMatch =
    form.confirmPassword.length > 0 && form.motDePasse === form.confirmPassword;
  const passwordsMismatch =
    form.confirmPassword.length > 0 && form.motDePasse !== form.confirmPassword;

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.nom.trim() || !form.prenom.trim() || !form.email.trim()) {
      setError('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    if (form.motDePasse.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    if (form.motDePasse !== form.confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setSubmitting(true);
    try {
      // N'envoyer que les champs attendus par le backend (jamais confirmPassword)
      await register({
        nom: form.nom.trim(),
        prenom: form.prenom.trim(),
        email: form.email.trim(),
        motDePasse: form.motDePasse,
        telephone: form.telephone.trim(),
        adresse: form.adresse.trim(),
      });
      showSuccess('Compte citoyen créé avec succès !');
      navigate('/login', {
        state: {
          successMessage: 'Inscription réussie ! Vous pouvez maintenant vous connecter.',
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="eco-auth-wrapper">
      <div className="row g-0 w-100">
        {/* Panneau identité EcoVille */}
        <div className="col-lg-5 d-none d-lg-flex eco-auth-brand flex-column justify-content-between p-5">
          <Link to="/" className="d-flex align-items-center gap-2 text-decoration-none text-white">
            <div
              className="rounded-3 d-flex align-items-center justify-content-center"
              style={{ width: 42, height: 42, backgroundColor: '#10b981' }}
            >
              <Leaf size={22} color="#fff" />
            </div>
            <div>
              <div className="fw-bold fs-5 lh-1">EcoVille</div>
              <div className="text-white-50 small">Smart Urban Waste Management</div>
            </div>
          </Link>

          <div>
            <span className="badge rounded-pill bg-white bg-opacity-10 text-white px-3 py-2 mb-3 d-inline-flex align-items-center gap-1">
              <Shield size={14} /> Espace Citoyen (RG07)
            </span>
            <h1 className="display-6 fw-bold mb-3">
              Participez à une ville plus propre et durable.
            </h1>
            <p className="text-white-50 mb-4">
              Créez votre compte citoyen en quelques secondes pour consulter les zones et points de
              collecte de votre municipalité et suivre vos réclamations.
            </p>
            <div className="d-flex flex-column gap-2 small text-white-50">
              <div className="d-flex align-items-center gap-2">
                <CheckCircle2 size={16} color="#34d399" />
                <span>Inscription publique sécurisée réservée au rôle Citoyen</span>
              </div>
              <div className="d-flex align-items-center gap-2">
                <CheckCircle2 size={16} color="#34d399" />
                <span>Chiffrement des mots de passe via bcrypt</span>
              </div>
            </div>
          </div>

          <div className="small text-white-50">
            EcoVille • Gestion de la collecte des déchets (Projet S22)
          </div>
        </div>

        {/* Formulaire d'inscription */}
        <div className="col-lg-7 d-flex align-items-center justify-content-center p-4 p-md-5">
          <div className="w-100 eco-fade-in" style={{ maxWidth: 540 }}>
            <div className="d-flex d-lg-none align-items-center gap-2 mb-4">
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{ width: 36, height: 36, backgroundColor: '#14532d' }}
              >
                <Leaf size={18} color="#10b981" />
              </div>
              <span className="fw-bold fs-5">EcoVille</span>
            </div>

            <div className="eco-card p-4 p-md-5">
              <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
                <div>
                  <h2 className="h4 fw-bold mb-1">Créer un compte Citoyen</h2>
                  <p className="text-muted small mb-0">
                    Renseignez vos informations personnelles ci-dessous.
                  </p>
                </div>
                <span
                  className="badge rounded-pill px-3 py-2"
                  style={{ backgroundColor: '#ecfdf5', color: '#047857' }}
                >
                  Rôle : CITOYEN
                </span>
              </div>

              {error && (
                <div className="alert alert-danger d-flex align-items-center gap-2 small py-2">
                  <AlertCircle size={16} className="flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="row g-3">
                  <div className="col-sm-6">
                    <label htmlFor="nom" className="form-label small fw-semibold">
                      Nom *
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0 text-muted">
                        <User size={15} />
                      </span>
                      <input
                        id="nom"
                        name="nom"
                        type="text"
                        className="form-control border-start-0"
                        value={form.nom}
                        onChange={handleChange}
                        minLength={2}
                        required
                      />
                    </div>
                  </div>

                  <div className="col-sm-6">
                    <label htmlFor="prenom" className="form-label small fw-semibold">
                      Prénom *
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0 text-muted">
                        <User size={15} />
                      </span>
                      <input
                        id="prenom"
                        name="prenom"
                        type="text"
                        className="form-control border-start-0"
                        value={form.prenom}
                        onChange={handleChange}
                        minLength={2}
                        required
                      />
                    </div>
                  </div>

                  <div className="col-12">
                    <label htmlFor="email" className="form-label small fw-semibold">
                      Adresse email *
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0 text-muted">
                        <Mail size={15} />
                      </span>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        className="form-control border-start-0"
                        placeholder="citoyen@example.com"
                        value={form.email}
                        onChange={handleChange}
                        autoComplete="email"
                        required
                      />
                    </div>
                  </div>

                  <div className="col-12">
                    <label htmlFor="motDePasse" className="form-label small fw-semibold">
                      Mot de passe (8 caractères minimum) *
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0 text-muted">
                        <Lock size={15} />
                      </span>
                      <input
                        id="motDePasse"
                        name="motDePasse"
                        type={showPassword ? 'text' : 'password'}
                        className="form-control border-start-0 border-end-0"
                        value={form.motDePasse}
                        onChange={handleChange}
                        minLength={8}
                        autoComplete="new-password"
                        required
                      />
                      <button
                        type="button"
                        className="input-group-text bg-light border-start-0 text-muted"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                        }
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>

                    {form.motDePasse && (
                      <div className="mt-2">
                        <div className="progress" style={{ height: 6 }}>
                          <div
                            className={`progress-bar bg-${strength.color}`}
                            role="progressbar"
                            style={{ width: `${strength.percent}%` }}
                            aria-valuenow={strength.percent}
                            aria-valuemin="0"
                            aria-valuemax="100"
                          />
                        </div>
                        <div className="d-flex justify-content-between mt-1">
                          <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                            Majuscule, chiffre et caractère spécial recommandés
                          </span>
                          <span
                            className={`fw-semibold text-${strength.color}`}
                            style={{ fontSize: '0.72rem' }}
                          >
                            {strength.label}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="col-12">
                    <label htmlFor="confirmPassword" className="form-label small fw-semibold">
                      Confirmer le mot de passe *
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0 text-muted">
                        <Lock size={15} />
                      </span>
                      <input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showConfirm ? 'text' : 'password'}
                        className={`form-control border-start-0 border-end-0 ${
                          passwordsMismatch ? 'is-invalid' : passwordsMatch ? 'is-valid' : ''
                        }`}
                        value={form.confirmPassword}
                        onChange={handleChange}
                        autoComplete="new-password"
                        required
                      />
                      <button
                        type="button"
                        className="input-group-text bg-light border-start-0 text-muted"
                        onClick={() => setShowConfirm((prev) => !prev)}
                        aria-label={
                          showConfirm
                            ? 'Masquer la confirmation'
                            : 'Afficher la confirmation'
                        }
                      >
                        {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    {passwordsMismatch && (
                      <div className="text-danger mt-1" style={{ fontSize: '0.75rem' }}>
                        Les mots de passe ne correspondent pas.
                      </div>
                    )}
                  </div>

                  <div className="col-sm-6">
                    <label htmlFor="telephone" className="form-label small fw-semibold">
                      Téléphone
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0 text-muted">
                        <Phone size={15} />
                      </span>
                      <input
                        id="telephone"
                        name="telephone"
                        type="text"
                        className="form-control border-start-0"
                        value={form.telephone}
                        onChange={handleChange}
                      />
                    </div>
                  </div>

                  <div className="col-sm-6">
                    <label htmlFor="adresse" className="form-label small fw-semibold">
                      Adresse
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0 text-muted">
                        <MapPin size={15} />
                      </span>
                      <input
                        id="adresse"
                        name="adresse"
                        type="text"
                        className="form-control border-start-0"
                        value={form.adresse}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-eco w-100 py-2 mt-4 d-inline-flex align-items-center justify-content-center gap-2"
                  disabled={submitting || passwordsMismatch}
                >
                  {submitting ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm"
                        role="status"
                        aria-hidden="true"
                      />
                      Création du compte...
                    </>
                  ) : (
                    'Créer mon compte Citoyen'
                  )}
                </button>
              </form>

              <div className="text-center small text-muted mt-4 pt-3 border-top">
                Déjà inscrit ?{' '}
                <Link to="/login" className="text-success fw-semibold text-decoration-none">
                  Se connecter
                </Link>
              </div>
            </div>

            <div className="text-center mt-3">
              <Link to="/" className="small text-muted text-decoration-none">
                ← Retour à l&apos;accueil
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
