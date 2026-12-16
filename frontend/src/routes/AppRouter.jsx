import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import ProtectedRoute from '../components/ProtectedRoute';
import { ROLES, useAuth } from '../context/AuthContext';
import LandingPage from '../pages/LandingPage';
import HomePage from '../pages/HomePage';
import RegisterPage from '../pages/RegisterPage';
import LoginPage from '../pages/LoginPage';
import ProfilePage from '../pages/ProfilePage';
import ZonesPage from '../pages/ZonesPage';
import PointsCollectePage from '../pages/PointsCollectePage';
import BacsPage from '../pages/BacsPage';
import CamionsPage from '../pages/CamionsPage';
import CamionDetailPage from '../pages/CamionDetailPage';
import MaintenancesPage from '../pages/MaintenancesPage';
import TourneesPage from '../pages/TourneesPage';
import UsersPage from '../pages/UsersPage';
import UnauthorizedPage from '../pages/UnauthorizedPage';

const CartographiePage = lazy(() => import('../pages/CartographiePage'));
const TourneeFormPage = lazy(() => import('../pages/TourneeFormPage'));
const TourneeDetailPage = lazy(() => import('../pages/TourneeDetailPage'));
const RelevesPage = lazy(() => import('../pages/RelevesPage'));
const AlertesPage = lazy(() => import('../pages/AlertesPage'));
const ReclamationsPage = lazy(() => import('../pages/ReclamationsPage'));
const NotificationsPage = lazy(() => import('../pages/NotificationsPage'));
const RapportsPage = lazy(() => import('../pages/RapportsPage'));

function PageFallback() {
  return (
    <div className="eco-card p-5 text-center">
      <div className="spinner-border text-success spinner-border-sm me-2" role="status" />
      <span className="text-muted small">Chargement du module...</span>
    </div>
  );
}

function RootEntry() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light">
        <div className="spinner-border text-success spinner-border-sm me-2" role="status" />
        <span className="text-muted small">Chargement d&apos;EcoVille...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  return (
    <MainLayout>
      <HomePage />
    </MainLayout>
  );
}

export default function AppRouter() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route path="/" element={<RootEntry />} />
        <Route
          path="/non-autorise"
          element={
            <MainLayout>
              <UnauthorizedPage />
            </MainLayout>
          }
        />
        <Route
          path="/zones"
          element={
            <MainLayout>
              <ProtectedRoute>
                <ZonesPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/points-collecte"
          element={
            <MainLayout>
              <ProtectedRoute>
                <PointsCollectePage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/bacs"
          element={
            <MainLayout>
              <ProtectedRoute>
                <BacsPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/cartographie"
          element={
            <MainLayout>
              <ProtectedRoute>
                <CartographiePage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/camions"
          element={
            <MainLayout>
              <ProtectedRoute
                allowedRoles={[ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR]}
              >
                <CamionsPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/camions/:id"
          element={
            <MainLayout>
              <ProtectedRoute
                allowedRoles={[ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR]}
              >
                <CamionDetailPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/maintenances"
          element={
            <MainLayout>
              <ProtectedRoute
                allowedRoles={[ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR]}
              >
                <MaintenancesPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/tournees"
          element={
            <MainLayout>
              <ProtectedRoute allowedRoles={[ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR]}>
                <TourneesPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/tournees/nouvelle"
          element={
            <MainLayout>
              <ProtectedRoute allowedRoles={[ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR]}>
                <TourneeFormPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/tournees/:id/modifier"
          element={
            <MainLayout>
              <ProtectedRoute allowedRoles={[ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR]}>
                <TourneeFormPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/tournees/:id"
          element={
            <MainLayout>
              <ProtectedRoute
                allowedRoles={[ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR]}
              >
                <TourneeDetailPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/mes-tournees"
          element={
            <MainLayout>
              <ProtectedRoute allowedRoles={[ROLES.AGENT_COLLECTE]}>
                <TourneesPage agentMode />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/releves"
          element={
            <MainLayout>
              <ProtectedRoute
                allowedRoles={[ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR]}
              >
                <RelevesPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/alertes"
          element={
            <MainLayout>
              <ProtectedRoute
                allowedRoles={[ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR]}
              >
                <AlertesPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/reclamations"
          element={
            <MainLayout>
              <ProtectedRoute>
                <ReclamationsPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/notifications"
          element={
            <MainLayout>
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/rapports"
          element={
            <MainLayout>
              <ProtectedRoute allowedRoles={[ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR]}>
                <RapportsPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route
          path="/utilisateurs"
          element={
            <MainLayout>
              <ProtectedRoute allowedRoles={[ROLES.ADMINISTRATEUR]}>
                <UsersPage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route path="/gestion-espace" element={<Navigate to="/utilisateurs" replace />} />
        <Route
          path="/profil"
          element={
            <MainLayout>
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            </MainLayout>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
