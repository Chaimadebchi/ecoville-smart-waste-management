import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import ProtectedRoute from '../components/ProtectedRoute';
import { ROLES } from '../context/AuthContext';
import HomePage from '../pages/HomePage';
import RegisterPage from '../pages/RegisterPage';
import LoginPage from '../pages/LoginPage';
import ProfilePage from '../pages/ProfilePage';
import ZonesPage from '../pages/ZonesPage';
import PointsCollectePage from '../pages/PointsCollectePage';
import BacsPage from '../pages/BacsPage';
import CartographiePage from '../pages/CartographiePage';
import TestCartePage from '../pages/TestCartePage';
import UnauthorizedPage from '../pages/UnauthorizedPage';

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/test-carte" element={<TestCartePage />} />

      <Route
        path="/"
        element={
          <MainLayout>
            <HomePage />
          </MainLayout>
        }
      />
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
        path="/profil"
        element={
          <MainLayout>
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          </MainLayout>
        }
      />
      <Route
        path="/gestion-espace"
        element={
          <MainLayout>
            <ProtectedRoute allowedRoles={[ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR]}>
              <div className="eco-card p-4">
                <h2 className="h4 text-success fw-bold mb-2">
                  Espace Gestion (Superviseur / Administrateur)
                </h2>
                <p className="text-muted mb-0">
                  Les prochains modules (Points de collecte, Bacs, Camions, Utilisateurs,
                  Tournées) seront intégrés ici progressivement.
                </p>
              </div>
            </ProtectedRoute>
          </MainLayout>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
