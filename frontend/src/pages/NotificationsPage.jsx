import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import {
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function NotificationsPage() {
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [page, setPage] = useState(1);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getMyNotifications({
        lue: onlyUnread ? false : '',
        page,
        limit: 15,
      });
      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount ?? res.unreadCount ?? 0);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  }, [onlyUnread, page, showError]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleOpen = async (notif) => {
    try {
      if (!notif.lue) {
        await markNotificationRead(notif._id);
      }
      if (notif.lienRessource) {
        navigate(notif.lienRessource);
      } else {
        await loadNotifications();
      }
    } catch (err) {
      showError(err.message);
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      showSuccess('Toutes vos notifications ont été marquées comme lues.');
      await loadNotifications();
    } catch (err) {
      showError(err.message);
    }
  };

  return (
    <div className="eco-card overflow-hidden">
      <div className="p-3 bg-white border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div className="d-flex align-items-center gap-2">
          <h2 className="h6 fw-bold mb-0">Centre de notifications</h2>
          {unreadCount > 0 && (
            <span className="badge rounded-pill bg-danger">{unreadCount} non lue(s)</span>
          )}
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className={`btn btn-sm ${onlyUnread ? 'btn-eco' : 'btn-outline-secondary'}`}
            onClick={() => {
              setOnlyUnread((prev) => !prev);
              setPage(1);
            }}
          >
            Non lues uniquement
          </button>
          <button
            type="button"
            className="btn btn-outline-success btn-sm d-inline-flex align-items-center gap-1"
            disabled={unreadCount === 0}
            onClick={handleMarkAll}
          >
            <CheckCheck size={15} />
            Tout marquer comme lu
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Aucune notification"
          description="Vous êtes à jour ! Les alertes et suivis de réclamations apparaîtront ici."
        />
      ) : (
        <div className="list-group list-group-flush">
          {notifications.map((n) => (
            <button
              key={n._id}
              type="button"
              onClick={() => handleOpen(n)}
              className={`list-group-item list-group-item-action p-3 text-start ${
                !n.lue ? 'bg-success bg-opacity-10' : ''
              }`}
            >
              <div className="d-flex justify-content-between align-items-start gap-2">
                <div className="fw-bold small text-dark d-flex align-items-center gap-2">
                  {!n.lue && (
                    <span
                      className="rounded-circle d-inline-block bg-success"
                      style={{ width: 8, height: 8 }}
                    />
                  )}
                  <span>{n.titre}</span>
                </div>
                <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {new Date(n.createdAt).toLocaleString('fr-FR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <div className="text-muted small mt-1">{n.message}</div>
            </button>
          ))}
        </div>
      )}

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        onPageChange={setPage}
      />
    </div>
  );
}
