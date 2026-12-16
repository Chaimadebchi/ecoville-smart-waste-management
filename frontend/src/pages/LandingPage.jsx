import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  Leaf,
  Lock,
  Mail,
  Map as MapIcon,
  MapPin,
  Menu,
  MessageSquareWarning,
  Phone,
  Recycle,
  ShieldCheck,
  Truck,
  Users,
  X,
} from 'lucide-react';

const SERVICES = [
  {
    icon: MapPin,
    title: 'Gestion des zones et points de collecte',
    description:
      'Structuration claire des secteurs municipaux et référencement géolocalisé de chaque point de collecte.',
  },
  {
    icon: MapIcon,
    title: 'Cartographie interactive',
    description:
      'Visualisation sur carte OpenStreetMap des zones, des points de collecte et de l’état des équipements.',
  },
  {
    icon: Truck,
    title: 'Gestion des camions et tournées',
    description:
      'Planification des tournées, suivi de la flotte, contrôle des maintenances et affectation des équipes terrain.',
  },
  {
    icon: BellRing,
    title: 'Suivi des bacs et alertes',
    description:
      'Suivi des niveaux de remplissage et de l’état des bacs afin d’intervenir avant tout débordement.',
  },
  {
    icon: MessageSquareWarning,
    title: 'Réclamations citoyennes',
    description:
      'Signalement simplifié des incidents de propreté urbaine avec suivi transparent du traitement municipal.',
  },
  {
    icon: BarChart3,
    title: 'Tableaux de bord et suivi',
    description:
      'Indicateurs opérationnels et historiques fiables pour aider les services municipaux à piloter la propreté.',
  },
];

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Créer un compte citoyen',
    description:
      'Inscrivez-vous gratuitement en quelques instants. L’inscription publique crée un compte Citoyen sécurisé.',
  },
  {
    step: '02',
    title: 'Accéder à son espace',
    description:
      'Connectez-vous à votre tableau de bord personnel EcoVille depuis un ordinateur, une tablette ou un mobile.',
  },
  {
    step: '03',
    title: 'Suivre les informations et services',
    description:
      'Consultez les zones couvertes, les points de collecte de votre quartier et la cartographie interactive.',
  },
  {
    step: '04',
    title: 'Déposer et suivre une réclamation',
    description:
      'Signalez un bac plein ou un besoin d’intervention et suivez l’avancement de sa prise en charge.',
  },
];

const ABOUT_PILLARS = [
  'Moderniser et fiabiliser l’organisation de la collecte municipale des déchets.',
  'Centraliser les zones, points de collecte et bacs dans un référentiel unique.',
  'Optimiser la gestion des camions, des maintenances et des tournées quotidiennes.',
  'Encourager la participation citoyenne pour des quartiers plus propres.',
  'Soutenir durablement la protection de l’environnement urbain.',
];

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const elements = document.querySelectorAll('.eco-reveal');
    if (!('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('eco-reveal-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('eco-reveal-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <div className="eco-landing d-flex flex-column min-vh-100">
      {/* A. Navbar */}
      <header className="eco-landing-nav py-3">
        <div className="container">
          <div className="d-flex align-items-center justify-content-between gap-3">
            <a
              href="#accueil"
              className="d-flex align-items-center gap-2 text-decoration-none text-dark"
            >
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{ width: 40, height: 40, backgroundColor: '#14532d' }}
              >
                <Leaf size={20} color="#4ade80" />
              </div>
              <div>
                <div className="fw-bold fs-5 lh-1" style={{ color: '#14532d' }}>
                  EcoVille
                </div>
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                  Smart Urban Waste Management
                </div>
              </div>
            </a>

            <nav className="d-none d-lg-flex align-items-center gap-4" aria-label="Navigation principale">
              <a href="#accueil" className="eco-nav-link">
                Accueil
              </a>
              <a href="#services" className="eco-nav-link">
                Nos services
              </a>
              <a href="#apropos" className="eco-nav-link">
                À propos
              </a>
              <a href="#contact" className="eco-nav-link">
                Contact
              </a>
            </nav>

            <div className="d-none d-lg-flex align-items-center gap-2">
              <Link to="/login" className="btn btn-outline-success btn-sm px-3 fw-semibold rounded-3">
                Connexion
              </Link>
              <Link to="/register" className="btn btn-eco-primary btn-sm px-3">
                Inscription
              </Link>
            </div>

            <button
              type="button"
              className="btn btn-light border d-lg-none p-2"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          {mobileMenuOpen && (
            <div className="d-lg-none pt-3 mt-3 border-top d-flex flex-column gap-3">
              <a href="#accueil" className="eco-nav-link" onClick={closeMenu}>
                Accueil
              </a>
              <a href="#services" className="eco-nav-link" onClick={closeMenu}>
                Nos services
              </a>
              <a href="#apropos" className="eco-nav-link" onClick={closeMenu}>
                À propos
              </a>
              <a href="#contact" className="eco-nav-link" onClick={closeMenu}>
                Contact
              </a>
              <div className="d-flex gap-2 pt-2 border-top">
                <Link
                  to="/login"
                  className="btn btn-outline-success btn-sm flex-grow-1 fw-semibold"
                  onClick={closeMenu}
                >
                  Connexion
                </Link>
                <Link
                  to="/register"
                  className="btn btn-eco-primary btn-sm flex-grow-1"
                  onClick={closeMenu}
                >
                  Inscription
                </Link>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="flex-grow-1">
        {/* B. Hero Section */}
        <section id="accueil" className="eco-hero py-5 py-lg-6">
          <div className="container py-3 py-lg-5">
            <div className="row align-items-center g-5">
              <div className="col-lg-6 eco-hero-enter">
                <span
                  className="badge rounded-pill px-3 py-2 mb-3 fw-semibold d-inline-flex align-items-center gap-2"
                  style={{ backgroundColor: '#dcfce7', color: '#15803d' }}
                >
                  <Recycle size={15} />
                  Plateforme Municipale de Propreté Urbaine
                </span>
                <h1
                  className="display-5 fw-bold mb-3"
                  style={{ color: '#0f172a', letterSpacing: '-0.02em', lineHeight: 1.15 }}
                >
                  Ensemble, construisons une ville plus propre.
                </h1>
                <p className="lead text-muted mb-4" style={{ fontSize: '1.1rem', lineHeight: 1.65 }}>
                  Une gestion intelligente des déchets pour préserver notre environnement et
                  améliorer notre quotidien.
                </p>

                <div className="d-flex flex-wrap gap-3">
                  <Link
                    to="/register"
                    className="btn btn-eco-primary btn-lg px-4 d-inline-flex align-items-center gap-2"
                  >
                    Rejoindre EcoVille
                    <ArrowRight size={18} />
                  </Link>
                  <a
                    href="#services"
                    className="btn btn-outline-secondary btn-lg px-4 rounded-3 fw-semibold"
                  >
                    Découvrir nos services
                  </a>
                </div>

                <div className="d-flex flex-wrap gap-4 mt-4 pt-2 small text-muted">
                  <span className="d-inline-flex align-items-center gap-2">
                    <ShieldCheck size={16} color="#16a34a" />
                    Inscription citoyenne sécurisée
                  </span>
                  <span className="d-inline-flex align-items-center gap-2">
                    <Users size={16} color="#16a34a" />
                    Au service des citoyens et des municipalités
                  </span>
                </div>
              </div>

              <div className="col-lg-6 eco-hero-enter">
                <div className="eco-hero-img-wrap">
                  <img
                    src="/images/hero-ecoville.jpg"
                    alt="Avenue urbaine moderne, propre et arborée illustrant la démarche EcoVille"
                    loading="eager"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* C. À propos d'EcoVille */}
        <section id="apropos" className="py-5 bg-white">
          <div className="container py-4 eco-reveal">
            <div className="row align-items-center g-5">
              <div className="col-lg-5">
                <span className="text-uppercase fw-bold small" style={{ color: '#16a34a', letterSpacing: '0.06em' }}>
                  À propos d’EcoVille
                </span>
                <h2 className="h2 fw-bold mt-2 mb-3">
                  Une plateforme digitale conçue pour la propreté durable de votre commune
                </h2>
                <p className="text-muted mb-0" style={{ lineHeight: 1.7 }}>
                  EcoVille réunit les équipes municipales, les agents de terrain et les habitants
                  autour d’un outil clair et fiable. Chaque action — de la planification d’une
                  tournée au signalement citoyen — contribue à un cadre de vie plus sain.
                </p>
              </div>
              <div className="col-lg-7">
                <div className="p-4 p-md-5 rounded-4 border" style={{ backgroundColor: '#f8fafc' }}>
                  <div className="d-flex flex-column gap-3">
                    {ABOUT_PILLARS.map((pillar) => (
                      <div key={pillar} className="d-flex align-items-start gap-3">
                        <CheckCircle2
                          size={20}
                          color="#16a34a"
                          className="flex-shrink-0 mt-1"
                        />
                        <span className="fw-medium text-dark">{pillar}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* D. Nos services */}
        <section id="services" className="py-5" style={{ backgroundColor: '#f4f7f5' }}>
          <div className="container py-4 eco-reveal">
            <div className="text-center mx-auto mb-5" style={{ maxWidth: 680 }}>
              <span className="text-uppercase fw-bold small" style={{ color: '#16a34a', letterSpacing: '0.06em' }}>
                Nos services
              </span>
              <h2 className="h2 fw-bold mt-2 mb-3">
                Des outils complets pour organiser la collecte urbaine
              </h2>
              <p className="text-muted mb-0">
                Les modules opérationnels et citoyens d’EcoVille sont accessibles depuis votre
                espace personnel sécurisé selon votre rôle.
              </p>
            </div>

            <div className="row g-4">
              {SERVICES.map((service) => {
                const Icon = service.icon;
                return (
                  <div key={service.title} className="col-md-6 col-lg-4">
                    <div className="eco-service-card d-flex flex-column">
                      <div className="eco-service-icon">
                        <Icon size={24} />
                      </div>
                      <h3 className="h5 fw-bold mb-2">{service.title}</h3>
                      <p className="text-muted small mb-3 flex-grow-1" style={{ lineHeight: 1.6 }}>
                        {service.description}
                      </p>
                      <div className="d-inline-flex align-items-center gap-1 text-muted" style={{ fontSize: '0.76rem' }}>
                        <Lock size={12} />
                        <span>Disponible après connexion</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* E. Sensibilisation environnementale */}
        <section className="eco-awareness-section py-5">
          <div className="container py-4 eco-reveal">
            <div className="row align-items-center g-5">
              <div className="col-lg-6">
                <div className="eco-hero-img-wrap border-0">
                  <img
                    src="/images/awareness-ecoville.jpg"
                    alt="Parc urbain propre et espaces publics préservés grâce au tri et à la collecte responsable"
                    loading="lazy"
                  />
                </div>
              </div>
              <div className="col-lg-6">
                <span
                  className="badge rounded-pill px-3 py-2 mb-3"
                  style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#dcfce7' }}
                >
                  Engagement écologique
                </span>
                <h2 className="display-6 fw-bold mb-3">
                  Notre ville, notre responsabilité.
                </h2>
                <p className="text-white-50 mb-4" style={{ fontSize: '1.05rem', lineHeight: 1.7 }}>
                  Une collecte mieux coordonnée, des points de dépôt respectés et des signalements
                  rapides permettent de protéger nos quartiers, nos espaces publics et nos
                  ressources naturelles. Chaque geste citoyen renforce l’efficacité du service
                  municipal.
                </p>
                <Link
                  to="/register"
                  className="btn btn-light text-success fw-bold px-4 py-2 rounded-3 d-inline-flex align-items-center gap-2"
                >
                  Participer à la démarche
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* F. Comment ça marche */}
        <section id="parcours" className="py-5 bg-white">
          <div className="container py-4 eco-reveal">
            <div className="text-center mx-auto mb-5" style={{ maxWidth: 640 }}>
              <span className="text-uppercase fw-bold small" style={{ color: '#16a34a', letterSpacing: '0.06em' }}>
                Comment ça marche
              </span>
              <h2 className="h2 fw-bold mt-2 mb-3">
                Votre parcours citoyen en 4 étapes simples
              </h2>
              <p className="text-muted mb-0">
                Rejoignez EcoVille et accédez rapidement aux services dédiés aux habitants de votre
                municipalité.
              </p>
            </div>

            <div className="row g-4">
              {JOURNEY_STEPS.map((item) => (
                <div key={item.step} className="col-sm-6 col-lg-3">
                  <div className="eco-service-card text-start">
                    <div className="eco-step-badge mb-3">{item.step}</div>
                    <h3 className="h6 fw-bold mb-2">{item.title}</h3>
                    <p className="text-muted small mb-0" style={{ lineHeight: 1.6 }}>
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* G. Final CTA */}
        <section className="py-5" style={{ backgroundColor: '#f4f7f5' }}>
          <div className="container eco-reveal">
            <div className="eco-cta-banner p-4 p-md-5 text-center shadow-sm">
              <h2 className="h2 fw-bold mb-3">
                Prêt à agir pour un cadre de vie plus propre ?
              </h2>
              <p className="text-white-50 mx-auto mb-4" style={{ maxWidth: 600 }}>
                Créez votre compte citoyen dès aujourd’hui pour consulter les informations de
                collecte et collaborer avec les services de votre municipalité.
              </p>
              <div className="d-flex flex-wrap justify-content-center gap-3">
                <Link
                  to="/register"
                  className="btn btn-light text-success fw-bold btn-lg px-4 rounded-3 d-inline-flex align-items-center gap-2"
                >
                  Créer mon compte citoyen
                  <ArrowRight size={18} />
                </Link>
                <Link
                  to="/login"
                  className="btn btn-outline-light btn-lg px-4 rounded-3 fw-semibold"
                >
                  Déjà inscrit ? Connexion
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* H. Footer & Contact */}
      <footer id="contact" className="bg-dark text-white pt-5 pb-4">
        <div className="container">
          <div className="row g-4 pb-4 border-bottom border-white border-opacity-10">
            <div className="col-lg-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <div
                  className="rounded-3 d-flex align-items-center justify-content-center"
                  style={{ width: 38, height: 38, backgroundColor: '#16a34a' }}
                >
                  <Leaf size={20} color="#ffffff" />
                </div>
                <span className="fw-bold fs-5">EcoVille</span>
              </div>
              <p className="text-white-50 small mb-0" style={{ lineHeight: 1.65 }}>
                Plateforme numérique municipale dédiée à la gestion intelligente de la collecte des
                déchets, au suivi des équipements et à la participation citoyenne.
              </p>
            </div>

            <div className="col-6 col-lg-2">
              <h3 className="h6 fw-bold mb-3">Navigation</h3>
              <ul className="list-unstyled small d-flex flex-column gap-2 mb-0">
                <li>
                  <a href="#accueil" className="text-white-50 text-decoration-none">
                    Accueil
                  </a>
                </li>
                <li>
                  <a href="#services" className="text-white-50 text-decoration-none">
                    Nos services
                  </a>
                </li>
                <li>
                  <a href="#apropos" className="text-white-50 text-decoration-none">
                    À propos
                  </a>
                </li>
                <li>
                  <a href="#parcours" className="text-white-50 text-decoration-none">
                    Comment ça marche
                  </a>
                </li>
              </ul>
            </div>

            <div className="col-6 col-lg-3">
              <h3 className="h6 fw-bold mb-3">Accès plateforme</h3>
              <ul className="list-unstyled small d-flex flex-column gap-2 mb-0">
                <li>
                  <Link to="/login" className="text-white-50 text-decoration-none">
                    Connexion à mon espace
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="text-white-50 text-decoration-none">
                    Créer un compte citoyen
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-lg-3">
              <h3 className="h6 fw-bold mb-3">Contact municipal</h3>
              <ul className="list-unstyled small text-white-50 d-flex flex-column gap-2 mb-0">
                <li className="d-flex align-items-center gap-2">
                  <Mail size={15} color="#4ade80" />
                  <span>contact@ecoville.municipalite.tn</span>
                </li>
                <li className="d-flex align-items-center gap-2">
                  <Phone size={15} color="#4ade80" />
                  <span>Service Propreté Urbaine</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-4 d-flex flex-wrap justify-content-between align-items-center gap-2 small text-white-50">
            <span>© 2026 EcoVille – Smart Urban Waste Management. Tous droits réservés.</span>
            <span>Plateforme municipale écoresponsable</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
