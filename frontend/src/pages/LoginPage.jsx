import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Leaf,
  Lock,
  Mail,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const { showSuccess } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [forgotModalOpen, setForgotModalOpen] = useState(false);

  const successMessage = location.state?.successMessage || '';
  const redirectPath = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !motDePasse) {
      setError('Veuillez renseigner votre adresse email et votre mot de passe.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedUser = await login({ email: trimmedEmail, motDePasse }, rememberMe);
      showSuccess(`Bienvenue ${loggedUser?.prenom || ''} !`);
      navigate(redirectPath, { replace: true });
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
            <span className="badge rounded-pill bg-white bg-opacity-10 text-white px-3 py-2 mb-3">
              Plateforme Municipale Intelligente
            </span>
            <h1 className="display-6 fw-bold mb-3">
              Pilotez la propreté urbaine avec précision.
            </h1>
            <p className="text-white-50 mb-4">
              Centralisez la gestion des zones, points de collecte, tournées, capteurs de
              remplissage et réclamations citoyennes dans une interface unique.
            </p>
            <div className="d-flex flex-column gap-2 small text-white-50">
              <div className="d-flex align-items-center gap-2">
                <CheckCircle2 size={16} color="#34d399" />
                <span>Suivi en temps réel des zones et points de collecte</span>
              </div>
              <div className="d-flex align-items-center gap-2">
                <CheckCircle2 size={16} color="#34d399" />
                <span>Planification optimisée des tournées et du parc véhicules</span>
              </div>
              <div className="d-flex align-items-center gap-2">
                <CheckCircle2 size={16} color="#34d399" />
                <span>Accès sécurisé par rôle (Citoyen, Agent, Superviseur, Admin)</span>
              </div>
            </div>
          </div>

          <div className="small text-white-50">
            EcoVille • Gestion de la collecte des déchets (Projet S22)
          </div>
        </div>

        {/* Formulaire de connexion */}
        <div className="col-lg-7 d-flex align-items-center justify-content-center p-4 p-md-5">
          <div className="w-100 eco-fade-in" style={{ maxWidth: 440 }}>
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
              <h2 className="h4 fw-bold mb-1">Connexion à votre espace</h2>
              <p className="text-muted small mb-4">
                Entrez vos identifiants pour accéder à la plateforme EcoVille.
              </p>

              {successMessage && (
                <div className="alert alert-success d-flex align-items-center gap-2 small py-2">
                  <CheckCircle2 size={16} className="flex-shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              {error && (
                <div className="alert alert-danger d-flex align-items-center gap-2 small py-2">
                  <AlertCircle size={16} className="flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="loginEmail" className="form-label small fw-semibold">
                    Adresse email
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <Mail size={16} />
                    </span>
                    <input
                      id="loginEmail"
                      type="email"
                      className="form-control border-start-0"
                      placeholder="nom@municipalite.tn"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="loginPassword" className="form-label small fw-semibold">
                    Mot de passe
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 text-muted">
                      <Lock size={16} />
                    </span>
                    <input
                      id="loginPassword"
                      type={showPassword ? 'text' : 'password'}
                      className="form-control border-start-0 border-end-0"
                      placeholder="••••••••"
                      value={motDePasse}
                      onChange={(e) => setMotDePasse(e.target.value)}
                      autoComplete="current-password"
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
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div className="d-flex justify-content-between align-items-center mb-4">
                  <div className="form-check">
                    <input
                      id="rememberMe"
                      type="checkbox"
                      className="form-check-input"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <label htmlFor="rememberMe" className="form-check-label small text-muted">
                      Se souvenir de moi
                    </label>
                  </div>

                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none text-success fw-medium"
                    onClick={() => setForgotModalOpen(true)}
                  >
                    Mot de passe oublié ?
                  </button>
                </div>

                <button
                  type="submit"
                  className="btn btn-eco w-100 py-2 d-inline-flex align-items-center justify-content-center gap-2"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm"
                        role="status"
                        aria-hidden="true"
                      />
                      Connexion en cours...
                    </>
                  ) : (
                    <>
                      Se connecter
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>

              <div className="text-center small text-muted mt-4 pt-3 border-top">
                Pas encore de compte citoyen ?{' '}
                <Link to="/register" className="text-success fw-semibold text-decoration-none">
                  Créer un compte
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

      {forgotModalOpen && (
        <div
          className="modal d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg rounded-4 eco-fade-in">
              <div className="modal-header border-0 pb-0">
                <div className="d-flex align-items-center gap-2">
                  <HelpCircle size={20} className="text-success" />
                  <h3 className="h6 fw-bold mb-0">Réinitialisation du mot de passe</h3>
                </div>
                <button
                  type="button"
                  className="btn btn-link text-muted p-1"
                  onClick={() => setForgotModalOpen(false)}
                  aria-label="Fermer"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="modal-body small text-muted pt-3">
                La réinitialisation automatique par email n&apos;est pas activée sur cette
                plateforme. Veuillez contacter l&apos;administrateur de votre municipalité pour
                réinitialiser votre accès.
              </div>
              <div className="modal-footer border-0 pt-0">
                <button
                  type="button"
                  className="btn btn-eco btn-sm px-3"
                  onClick={() => setForgotModalOpen(false)}
                >
                  Compris
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
