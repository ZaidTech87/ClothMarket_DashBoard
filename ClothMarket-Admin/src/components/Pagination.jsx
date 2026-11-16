import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// `page` is 0-based, like the backend.
export default function Pagination({ page, totalPages, totalItems, onChange }) {
  if (!totalPages || totalPages <= 1) {
    return totalItems ? (
      <p className="mt-4 text-sm text-slate-500">{totalItems} total</p>
    ) : null;
  }
  return (
    <div className="mt-6 flex items-center justify-between gap-3">
      <p className="text-sm text-slate-500">
        Page {page + 1} of {totalPages}
        {totalItems ? ` · ${totalItems} total` : ""}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 0}
          onClick={() => onChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" /> Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages - 1}
          onClick={() => onChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:opacity-40"
        >
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
