"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  isLoading?: boolean;
}

export default function PaginationControls({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  isLoading = false,
}: PaginationControlsProps) {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  // Generate visible page numbers
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }

    // Always include page 1
    pages.push(1);

    if (currentPage > 3) {
      pages.push("...");
    }

    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (currentPage < totalPages - 2) {
      pages.push("...");
    }

    // Always include last page
    pages.push(totalPages);

    return pages;
  };

  const pageNumbers = getPageNumbers();

  return (
    <div className="pt-12 pb-6 border-t border-bordergray/60 flex flex-col sm:flex-row items-center justify-between gap-4 select-none">
      {/* Range Summary */}
      <div className="text-xs font-mono text-warmgray">
        Showing <span className="font-semibold text-charcoal">{startItem}</span> –{" "}
        <span className="font-semibold text-charcoal">{endItem}</span> of{" "}
        <span className="font-semibold text-charcoal">{totalItems}</span> photographs (Max 50/page)
      </div>

      {/* Page Navigation Controls */}
      <div className="flex items-center space-x-1.5">
        {/* Previous Button */}
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1 || isLoading}
          aria-label="Previous Page"
          className="inline-flex items-center space-x-1 px-3 py-2 text-xs font-medium uppercase tracking-wider border border-bordergray bg-ivory text-charcoal hover:bg-beige transition-colors disabled:opacity-40 disabled:pointer-events-none rounded-sm"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {/* Numbered Page Buttons */}
        <div className="flex items-center space-x-1">
          {pageNumbers.map((p, idx) => {
            if (p === "...") {
              return (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-2 py-1 text-xs font-mono text-warmgray/60"
                >
                  ...
                </span>
              );
            }

            const pageNum = Number(p);
            const isActive = pageNum === currentPage;

            return (
              <button
                key={`page-${pageNum}`}
                type="button"
                onClick={() => onPageChange(pageNum)}
                disabled={isLoading}
                aria-label={`Page ${pageNum}`}
                className={`w-8 h-8 flex items-center justify-center text-xs font-mono rounded-sm transition-colors ${
                  isActive
                    ? "bg-bronze text-ivory font-bold shadow-sm"
                    : "border border-bordergray/70 bg-ivory text-charcoal hover:bg-beige hover:border-bronze"
                }`}
              >
                {pageNum}
              </button>
            );
          })}
        </div>

        {/* Next Button */}
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages || isLoading}
          aria-label="Next Page"
          className="inline-flex items-center space-x-1 px-3 py-2 text-xs font-medium uppercase tracking-wider border border-bordergray bg-ivory text-charcoal hover:bg-beige transition-colors disabled:opacity-40 disabled:pointer-events-none rounded-sm"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

