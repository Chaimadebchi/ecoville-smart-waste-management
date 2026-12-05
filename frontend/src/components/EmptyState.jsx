import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'Aucune donnée disponible',
  description = 'Aucun élément ne correspond à vos critères actuels.',
  action = null,
}) {
  return (
    <div className="text-center py-5 px-3">
      <div
        className="mx-auto mb-3 rounded-circle d-inline-flex align-items-center justify-content-center"
        style={{ width: 56, height: 56, backgroundColor: '#ecfdf5', color: '#059669' }}
      >
        <Icon size={26} />
      </div>
      <h3 className="h6 fw-bold mb-1">{title}</h3>
      <p className="text-muted small mb-3 mx-auto" style={{ maxWidth: 380 }}>
        {description}
      </p>
      {action}
    </div>
  );
}
