import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';

export default function MainLayout({ children }) {
  const { isAuthenticated } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="d-flex flex-column min-vh-100">
        <header className="eco-header px-3 px-md-4 py-3">
          <div className="container d-flex align-items-center justify-content-between">
            <Link to="/" className="d-flex align-items-center gap-2 text-decoration-none text-dark">
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{ width: 36, height: 36, backgroundColor: '#16a34a' }}
              >
                <Leaf size={18} color="#ffffff" />
              </div>
              <div>
                <div className="fw-bold lh-1">EcoVille</div>
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                  Smart Urban Waste Management
                </div>
              </div>
            </Link>

            <div className="d-flex align-items-center gap-2">
              <Link className="btn btn-eco-outline btn-sm px-3" to="/login">
                Connexion
              </Link>
              <Link className="btn btn-eco btn-sm px-3" to="/register">
                Inscription
              </Link>
            </div>
          </div>
        </header>

        <main className="container py-4 flex-grow-1">{children}</main>

        <footer className="bg-white border-top py-3 text-center text-muted small">
          © 2026 EcoVille – Smart Urban Waste Management
        </footer>
      </div>
    );
  }

  return (
    <div className="eco-shell">
      <Sidebar
        open={sidebarOpen}
        collapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />
      <div className={`eco-main ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <Header onOpenSidebar={() => setSidebarOpen(true)} />
        <main className="p-3 p-md-4 flex-grow-1 eco-fade-in">{children}</main>
        <footer className="px-4 py-3 border-top bg-white text-muted small d-flex justify-content-between flex-wrap gap-2">
          <span>EcoVille – Smart Urban Waste Management</span>
          <span>Plateforme Municipale • © 2026</span>
        </footer>
      </div>
    </div>
  );
}
