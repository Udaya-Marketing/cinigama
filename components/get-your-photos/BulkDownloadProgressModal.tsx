"use client";

import { Download, X, Archive, CheckCircle2, RefreshCw } from "lucide-react";
import { DownloadProgress } from "@/lib/utils/download";

interface BulkDownloadProgressModalProps {
  isOpen: boolean;
  progress: DownloadProgress | null;
  isComplete: boolean;
  error?: string | null;
  onCancel: () => void;
  onClose: () => void;
}

export default function BulkDownloadProgressModal({
  isOpen,
  progress,
  isComplete,
  error,
  onCancel,
  onClose,
}: BulkDownloadProgressModalProps) {
  if (!isOpen) return null;

  const percent = progress?.percent ?? 0;
  const current = progress?.current ?? 0;
  const total = progress?.total ?? 0;

  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center p-4 sm:p-6 bg-charcoal/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="relative w-full max-w-md bg-ivory border border-bordergray shadow-2xl rounded-sm p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-bordergray/60">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-bronze/10 rounded-full text-bronze">
              {isComplete ? (
                <CheckCircle2 className="w-5 h-5 text-green-600" />
              ) : (
                <Archive className="w-5 h-5" />
              )}
            </div>
            <div>
              <span className="text-[10px] uppercase font-sans tracking-[0.25em] text-bronze font-semibold block">
                {isComplete ? "Download Complete" : "Bulk Download"}
              </span>
              <h3 className="font-serif text-lg sm:text-xl text-charcoal font-light">
                {isComplete ? "Archive Saved" : "Preparing Photo Archive"}
              </h3>
            </div>
          </div>

          {(isComplete || error) && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-warmgray hover:text-charcoal transition-colors rounded"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Content */}
        {error ? (
          <div className="space-y-4">
            <div className="p-4 bg-red-50 text-red-700 text-xs border border-red-200 rounded-sm">
              {error}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 bg-charcoal text-ivory text-xs uppercase tracking-widest font-medium hover:bg-bronze transition-colors"
            >
              Close
            </button>
          </div>
        ) : isComplete ? (
          <div className="space-y-5 text-center py-2">
            <p className="text-xs sm:text-sm text-warmgray font-light leading-relaxed">
              All {total} photographs have been packaged into your ZIP archive and downloaded to your device.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 bg-bronze text-ivory text-xs uppercase tracking-[0.2em] font-medium hover:bg-bronze-dark transition-colors shadow-sm"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Progress status */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-charcoal font-medium">
                  Photo {current} of {total}
                </span>
                <span className="text-bronze font-semibold">{percent}%</span>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2.5 bg-beige rounded-full overflow-hidden border border-bordergray/50">
                <div
                  className="h-full bg-bronze transition-all duration-300 ease-out"
                  style={{ width: `${percent}%` }}
                />
              </div>

              {progress?.currentFilename && (
                <p className="text-[11px] font-mono text-warmgray truncate pt-1">
                  {progress.currentFilename}
                </p>
              )}
            </div>

            <p className="text-[11px] text-warmgray font-light">
              We are packaging all images into a single zip folder to bypass browser download popups. Please keep this tab open.
            </p>

            {/* Cancel Button */}
            <button
              type="button"
              onClick={onCancel}
              className="w-full py-2.5 border border-bordergray text-warmgray text-xs uppercase tracking-widest hover:text-charcoal hover:bg-beige transition-colors"
            >
              Cancel Download
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

