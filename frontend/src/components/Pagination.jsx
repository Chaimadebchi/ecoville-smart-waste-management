import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, totalPages, total, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  return (
    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 px-3 py-3 border-top bg-white">
      <div className="small text-muted">
        Page <span className="fw-semibold text-dark">{page}</span> sur{' '}
        <span className="fw-semibold text-dark">{totalPages}</span> ({total} élément(s))
      </div>
      <div className="btn-group btn-group-sm">
        <button
          type="button"
          className="btn btn-outline-secondary d-inline-flex align-items-center gap-1"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={15} />
          Précédent
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary d-inline-flex align-items-center gap-1"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Suivant
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
