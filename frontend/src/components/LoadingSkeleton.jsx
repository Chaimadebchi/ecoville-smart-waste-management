export default function LoadingSkeleton({ rows = 3 }) {
  return (
    <div className="d-flex flex-column gap-3 p-3">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="eco-skeleton" style={{ height: idx === 0 ? 28 : 48 }} />
      ))}
    </div>
  );
}
