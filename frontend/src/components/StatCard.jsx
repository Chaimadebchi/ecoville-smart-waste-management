export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'success' }) {
  const toneStyles = {
    success: { bg: '#ecfdf5', color: '#059669' },
    forest: { bg: '#dcfce7', color: '#14532d' },
    warning: { bg: '#fef3c7', color: '#d97706' },
    info: { bg: '#e0f2fe', color: '#0284c7' },
    danger: { bg: '#fee2e2', color: '#dc2626' },
  };
  const style = toneStyles[tone] || toneStyles.success;

  return (
    <div className="eco-card eco-card-hover p-3 h-100">
      <div className="d-flex justify-content-between align-items-start gap-2">
        <div>
          <div className="text-muted small fw-semibold mb-1">{title}</div>
          <div className="h4 fw-bold mb-1">{value}</div>
          {subtitle && <div className="text-muted small">{subtitle}</div>}
        </div>
        {Icon && (
          <div
            className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
            style={{ width: 42, height: 42, backgroundColor: style.bg, color: style.color }}
          >
            <Icon size={20} />
          </div>
        )}
      </div>
    </div>
  );
}
