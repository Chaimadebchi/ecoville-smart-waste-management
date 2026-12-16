import {
  BarChart3,
  Bell,
  BellRing,
  ClipboardList,
  Gauge,
  LayoutDashboard,
  Map as MapIcon,
  MapPin,
  MapPinned,
  MessageSquarePlus,
  MessageSquareWarning,
  Route as RouteIcon,
  Trash2,
  Truck,
  UserCircle,
  Users,
  Wrench,
} from 'lucide-react';
import { ROLES } from '../context/AuthContext';

export const ROLE_LABELS = {
  [ROLES.CITOYEN]: 'Citoyen',
  [ROLES.AGENT_COLLECTE]: 'Agent de collecte',
  [ROLES.SUPERVISEUR]: 'Superviseur',
  [ROLES.ADMINISTRATEUR]: 'Administrateur',
};

/**
 * Configuration centralisée de la navigation par rôle.
 * Chaque entrée correspond strictement à une route réelle existante.
 */
export const getNavigationByRole = (role) => {
  switch (role) {
    case ROLES.CITOYEN:
      return [
        {
          label: 'Mon espace',
          items: [
            { to: '/', end: true, label: 'Dashboard', icon: LayoutDashboard },
            { to: '/cartographie', label: 'Cartographie', icon: MapIcon },
            { to: '/points-collecte', label: 'Points de collecte', icon: MapPinned },
          ],
        },
        {
          label: 'Réclamations',
          items: [
            { to: '/reclamations', end: true, label: 'Mes réclamations', icon: MessageSquareWarning },
            { to: '/reclamations?nouvelle=1', label: 'Nouvelle réclamation', icon: MessageSquarePlus },
          ],
        },
        {
          label: 'Compte',
          items: [
            { to: '/notifications', label: 'Notifications', icon: Bell },
            { to: '/profil', label: 'Mon profil', icon: UserCircle },
          ],
        },
      ];

    case ROLES.AGENT_COLLECTE:
      return [
        {
          label: 'Terrain',
          items: [
            { to: '/', end: true, label: 'Dashboard', icon: LayoutDashboard },
            { to: '/mes-tournees', label: 'Mes tournées', icon: ClipboardList },
            { to: '/cartographie', label: 'Cartographie', icon: MapIcon },
          ],
        },
        {
          label: 'Compte',
          items: [
            { to: '/notifications', label: 'Notifications', icon: Bell },
            { to: '/profil', label: 'Mon profil', icon: UserCircle },
          ],
        },
      ];

    case ROLES.SUPERVISEUR:
      return [
        {
          label: 'Pilotage',
          items: [
            { to: '/', end: true, label: 'Dashboard', icon: LayoutDashboard },
            { to: '/cartographie', label: 'Cartographie', icon: MapIcon },
          ],
        },
        {
          label: 'Référentiel',
          items: [
            { to: '/zones', label: 'Zones', icon: MapPin },
            { to: '/points-collecte', label: 'Points de collecte', icon: MapPinned },
            { to: '/bacs', label: 'Bacs', icon: Trash2 },
          ],
        },
        {
          label: 'Flotte & Collecte',
          items: [
            { to: '/camions', label: 'Camions', icon: Truck },
            { to: '/maintenances', label: 'Maintenances', icon: Wrench },
            { to: '/tournees', label: 'Tournées', icon: RouteIcon },
          ],
        },
        {
          label: 'Suivi & Analyse',
          items: [
            { to: '/reclamations', label: 'Réclamations', icon: MessageSquareWarning },
            { to: '/releves', label: 'Relevés', icon: Gauge },
            { to: '/alertes', label: 'Alertes', icon: BellRing },
            { to: '/rapports', label: 'Rapports', icon: BarChart3 },
          ],
        },
        {
          label: 'Compte',
          items: [
            { to: '/notifications', label: 'Notifications', icon: Bell },
            { to: '/profil', label: 'Mon profil', icon: UserCircle },
          ],
        },
      ];

    case ROLES.ADMINISTRATEUR:
      return [
        {
          label: 'Administration',
          items: [
            { to: '/', end: true, label: 'Dashboard', icon: LayoutDashboard },
            { to: '/utilisateurs', label: 'Utilisateurs & Rôles', icon: Users },
          ],
        },
        {
          label: 'Compte',
          items: [
            { to: '/notifications', label: 'Notifications', icon: Bell },
            { to: '/profil', label: 'Mon profil', icon: UserCircle },
          ],
        },
      ];

    default:
      return [];
  }
};
