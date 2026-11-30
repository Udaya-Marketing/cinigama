"use client";

import { Suspense, useEffect, useState, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  Sparkles,
  Camera,
  Filter,
  CheckCircle2,
  Download,
  Search,
  Eye,
  RefreshCw,
  Clock,
  Heart,
  Archive,
} from "lucide-react";
import {
  EventData,
  PhotoSearchItem,
  SearchResponse,
} from "@/types/photo-portal";
import {
  fetchEventWithDetails,
  getPhotoViewUrl,
} from "@/lib/api/events";
import {
  downloadPhotosAsZip,
  DownloadProgress,
} from "@/lib/utils/download";
import NoEventFound from "@/components/get-your-photos/NoEventFound";
import EventHeader from "@/components/get-your-photos/EventHeader";
import PhotoCard from "@/components/get-your-photos/PhotoCard";
import PhotoLightbox from "@/components/get-your-photos/PhotoLightbox";
import SelfieUploadModal from "@/components/get-your-photos/SelfieUploadModal";
import BulkDownloadProgressModal from "@/components/get-your-photos/BulkDownloadProgressModal";
import PaginationControls from "@/components/get-your-photos/PaginationControls";
import Footer from "@/components/Footer";

// Max photos per page as requested
const PAGE_SIZE = 50;

function GetYourPhotosContent() {
  const searchParams = useSearchParams();
  const rawId = searchParams.get("id");

  // Validate ID: null, empty string, or "null" string
  const isInvalidId =
    !rawId ||
    rawId.trim() === "" ||
    rawId.trim().toLowerCase() === "null" ||
    rawId.trim().toLowerCase() === "undefined";

  const eventIdentifier = isInvalidId ? null : rawId.trim();

  // Core Data State
  const [loading, setLoading] = useState(true);
  const [eventData, setEventData] = useState<EventData | null>(null);
  const [photos, setPhotos] = useState<PhotoSearchItem[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchSummary, setSearchSummary] = useState<string | null>(null);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [serverTotalPages, setServerTotalPages] = useState(1);
  const [serverTotalCount, setServerTotalCount] = useState(0);
  const [isPageLoading, setIsPageLoading] = useState(false);

  // Filter & Search
  const [activeFilter, setActiveFilter] = useState<"all" | "matched" | "public">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [isSelfieModalOpen, setIsSelfieModalOpen] = useState(false);
  const [lightboxItemIndex, setLightboxItemIndex] = useState<number | null>(null);

  // Bulk Download State
  const [isBulkDownloadModalOpen, setIsBulkDownloadModalOpen] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<DownloadProgress | null>(null);
  const [isBulkComplete, setIsBulkComplete] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // DOM Ref for smooth scroll to top of gallery on page change
  const galleryTopRef = useRef<HTMLDivElement | null>(null);

  // Fetch initial event and public photos on mount or when eventIdentifier changes
  useEffect(() => {
    if (!eventIdentifier) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    const loadEventDetails = async () => {
      setLoading(true);
      try {
        const result = await fetchEventWithDetails(eventIdentifier, 1, PAGE_SIZE);

        if (isMounted) {
          if (result && result.event) {
            setEventData(result.event);
            setPhotos(result.photos || []);
            setCurrentPage(result.page || 1);
            setServerTotalPages(result.total_pages || 1);
            setServerTotalCount(result.total_photos || (result.photos?.length ?? 0));
          } else {
            setEventData(null);
          }
        }
      } catch (err) {
        console.error("Failed to load event data:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadEventDetails();
    return () => {
      isMounted = false;
    };
  }, [eventIdentifier]);

  // Handle Search Result from SelfieUploadModal
  const handleSearchSuccess = (response: SearchResponse) => {
    if (!response.success || !response.data) return;

    const data = response.data;
    setSessionId(data.session_id);
    setHasSearched(true);
    setSearchSummary(
      response.message ||
        `Found ${data.matched_count} matching photo(s) and ${data.public_count} public photo(s)`
    );

    // Merge & sort: face matches first, then public photos
    const sorted = [...data.items].sort((a, b) => {
      if (a.match_type === "face_match" && b.match_type !== "face_match") return -1;
      if (b.match_type === "face_match" && a.match_type !== "face_match") return 1;
      return (b.similarity_score || 0) - (a.similarity_score || 0);
    });

    setPhotos(sorted);
    setCurrentPage(1);

    // Switch to 'matched' tab if matches exist so attendee sees their photos right away
    if (data.matched_count > 0) {
      setActiveFilter("matched");
    } else {
      setActiveFilter("all");
    }
  };

  // Switch filter tab and reset page to 1
  const handleFilterChange = (tab: "all" | "matched" | "public") => {
    setActiveFilter(tab);
    setCurrentPage(1);
  };

  // Search input change and reset page to 1
  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    setCurrentPage(1);
  };

  // Filtered photos based on active tab and search query
  const filteredPhotos = useMemo(() => {
    let result = photos;

    if (activeFilter === "matched") {
      result = result.filter((item) => item.match_type === "face_match");
    } else if (activeFilter === "public") {
      result = result.filter((item) => item.match_type === "public");
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((item) =>
        item.photo.original_filename?.toLowerCase().includes(q)
      );
    }

    return result;
  }, [photos, activeFilter, searchQuery]);

  const matchedCount = useMemo(
    () => photos.filter((p) => p.match_type === "face_match").length,
    [photos]
  );

  const publicCount = useMemo(
    () => photos.filter((p) => p.match_type === "public").length,
    [photos]
  );

  // Pagination calculation (Max 50 images per page)
  const totalFilteredCount = filteredPhotos.length;
  const totalPages = Math.max(1, Math.ceil(totalFilteredCount / PAGE_SIZE));

  // Slice displayed photos to max 50 for the current page
  const displayedPhotos = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filteredPhotos.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredPhotos, currentPage]);

  // Handle page navigation
  const handlePageChange = async (newPage: number) => {
    if (newPage < 1 || newPage > totalPages || newPage === currentPage) return;

    // If server pagination is needed (when !hasSearched and server has more pages than loaded)
    if (!hasSearched && serverTotalPages > 1 && totalFilteredCount <= PAGE_SIZE) {
      setIsPageLoading(true);
      try {
        const result = await fetchEventWithDetails(eventIdentifier!, newPage, PAGE_SIZE);
        if (result && result.photos) {
          setPhotos(result.photos);
          setCurrentPage(newPage);
        }
      } catch (err) {
        console.error("Error loading page:", err);
      } finally {
        setIsPageLoading(false);
      }
    } else {
      setCurrentPage(newPage);
    }

    // Smooth scroll to top of gallery container
    if (galleryTopRef.current) {
      const targetY = galleryTopRef.current.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: targetY, behavior: "smooth" });
    }
  };

  // Helper to trigger bulk download of any list of photos as a single ZIP
  const startBulkZipDownload = async (
    itemsToDownload: PhotoSearchItem[],
    zipName: string
  ) => {
    if (itemsToDownload.length === 0 || !eventData) return;

    const activeEventId = eventData.id || eventIdentifier!;
    const downloadPayload = itemsToDownload.map((item) => {
      const url =
        item.photo.url || getPhotoViewUrl(activeEventId, item.photo.id, sessionId);
      const filename =
        item.photo.original_filename || `photo-${item.photo.id}.jpg`;
      return { url, filename };
    });

    setIsBulkDownloadModalOpen(true);
    setIsBulkComplete(false);
    setBulkError(null);
    setBulkProgress({
      current: 0,
      total: downloadPayload.length,
      percent: 0,
      currentFilename: "Initializing download package...",
    });

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await downloadPhotosAsZip(
        downloadPayload,
        zipName,
        (prog) => setBulkProgress(prog),
        controller.signal
      );
      setIsBulkComplete(true);
    } catch (err: unknown) {
      if (controller.signal.aborted) {
        setIsBulkDownloadModalOpen(false);
      } else {
        const message =
          err instanceof Error ? err.message : "Error creating zip download archive";
        setBulkError(message);
      }
    } finally {
      abortControllerRef.current = null;
    }
  };

  // Bulk download all matched photos as ZIP
  const handleDownloadAllMatches = () => {
    const matchedPhotos = photos.filter((p) => p.match_type === "face_match");
    const eventNameSlug = (eventData?.name || "event")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    startBulkZipDownload(matchedPhotos, `${eventNameSlug}-my-matches.zip`);
  };

  // Bulk download current filtered view as ZIP
  const handleDownloadCurrentView = () => {
    const eventNameSlug = (eventData?.name || "event")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    const filterSuffix =
      activeFilter === "matched"
        ? "matches"
        : activeFilter === "public"
        ? "public-gallery"
        : "all-photos";
    startBulkZipDownload(filteredPhotos, `${eventNameSlug}-${filterSuffix}.zip`);
  };

  // Cancel bulk download
  const handleCancelBulkDownload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsBulkDownloadModalOpen(false);
  };

  // If no ID or null, render the empty state
  if (isInvalidId || !eventIdentifier) {
    return (
      <NoEventFound reason="No event ID was provided in the link. Please check your event invitation or QR code." />
    );
  }

  // Loading skeleton
  if (loading) {
    return (
      <div className="min-h-screen bg-ivory pt-32 sm:pt-40 pb-24 px-6 sm:px-8">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="space-y-4 max-w-2xl">
            <div className="h-4 w-32 bg-beige animate-pulse rounded" />
            <div className="h-12 w-3/4 bg-beige animate-pulse rounded" />
            <div className="h-4 w-full bg-beige animate-pulse rounded" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 bg-beige animate-pulse rounded" />
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 pt-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] bg-beige animate-pulse rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // If event failed to load
  if (!eventData) {
    return (
      <NoEventFound
        reason={`Could not locate event "${eventIdentifier}". Please verify the event link or code.`}
      />
    );
  }

  const canonicalEventId = eventData.id || eventIdentifier;

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      {/* 01: Event Header & Statistics */}
      <EventHeader
        event={eventData}
        totalPhotos={photos.length}
        matchedCount={matchedCount}
        publicCount={publicCount}
        hasSearched={hasSearched}
        onOpenSelfieModal={() => setIsSelfieModalOpen(true)}
        onDownloadAllMatches={matchedCount > 0 ? handleDownloadAllMatches : undefined}
      />

      {/* 02: Main Gallery Body */}
      <main
        ref={galleryTopRef}
        className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-10 sm:py-16"
      >
        {/* Banner if search was just performed */}
        {hasSearched && searchSummary && (
          <div className="mb-10 p-5 bg-beige/60 border border-bronze/40 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in slide-in-from-top-3 duration-500">
            <div className="flex items-center space-x-3 text-charcoal">
              <div className="w-9 h-9 rounded-full bg-bronze/15 flex items-center justify-center text-bronze flex-shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-sans uppercase tracking-[0.25em] text-bronze font-semibold block">
                  AI Face Match Complete
                </span>
                <p className="text-sm font-medium">{searchSummary}</p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setIsSelfieModalOpen(true)}
                className="text-xs uppercase tracking-wider text-bronze hover:underline font-medium inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Search Different Selfie</span>
              </button>
            </div>
          </div>
        )}

        {/* Private Photos Callout Banner (shown before user has uploaded selfie) */}
        {!hasSearched && (
          <div className="mb-12 p-6 sm:p-8 bg-charcoal text-ivory rounded-sm shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 border border-bronze/30">
            <div className="space-y-2 max-w-xl">
              <div className="flex items-center space-x-2 text-bronze">
                <Sparkles className="w-4 h-4 text-bronze animate-pulse" />
                <span className="text-[10px] uppercase font-sans tracking-[0.25em] font-semibold text-bronze">
                  Private Gallery Access
                </span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl font-light text-ivory">
                Looking for photos of yourself?
              </h3>
              <p className="text-ivory/70 text-xs sm:text-sm font-light leading-relaxed">
                Guest privacy is protected. Upload a quick selfie or snap a live photo to
                automatically scan, match, and unlock your private portraits from this event.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsSelfieModalOpen(true)}
              className="inline-flex items-center justify-center space-x-2.5 px-6 py-3.5 bg-bronze hover:bg-bronze-light text-ivory text-xs uppercase tracking-[0.2em] font-medium transition-colors shadow-lg self-start md:self-auto"
            >
              <Camera className="w-4 h-4" />
              <span>Unlock My Photos</span>
            </button>
          </div>
        )}

        {/* 03: Controls Strip: Filter Tabs + Search Input + Bulk Download Action */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8 pb-5 border-b border-bordergray/70">
          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleFilterChange("all")}
              className={`px-4 py-2 text-xs uppercase tracking-[0.16em] font-medium transition-colors rounded-sm ${
                activeFilter === "all"
                  ? "bg-charcoal text-ivory"
                  : "bg-beige/60 text-charcoal hover:bg-beige border border-bordergray/60"
              }`}
            >
              All Photos ({photos.length})
            </button>

            {hasSearched && (
              <button
                type="button"
                onClick={() => handleFilterChange("matched")}
                className={`inline-flex items-center space-x-1.5 px-4 py-2 text-xs uppercase tracking-[0.16em] font-medium transition-colors rounded-sm ${
                  activeFilter === "matched"
                    ? "bg-bronze text-ivory shadow-sm"
                    : "bg-beige/60 text-bronze hover:bg-beige border border-bronze/40"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>My Matches ({matchedCount})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleFilterChange("public")}
              className={`px-4 py-2 text-xs uppercase tracking-[0.16em] font-medium transition-colors rounded-sm ${
                activeFilter === "public"
                  ? "bg-charcoal text-ivory"
                  : "bg-beige/60 text-charcoal hover:bg-beige border border-bordergray/60"
              }`}
            >
              Public Gallery ({publicCount})
            </button>
          </div>

          {/* Right Controls: Search & Bulk Download */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search by Filename */}
            <div className="relative min-w-[200px]">
              <input
                type="text"
                placeholder="Search filename..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-ivory border border-bordergray text-charcoal placeholder:text-warmgray/50 text-xs focus:outline-none focus:border-bronze font-mono rounded-sm transition-colors"
              />
              <Search className="w-3.5 h-3.5 text-warmgray absolute left-3 top-1/2 -translate-y-1/2" />
            </div>

            {/* Bulk Download Button for Current Filter */}
            {filteredPhotos.length > 0 && (
              <button
                type="button"
                onClick={handleDownloadCurrentView}
                className="inline-flex items-center justify-center space-x-2 px-4 py-2 bg-beige border border-bordergray hover:border-bronze text-charcoal text-xs uppercase tracking-wider font-medium transition-colors rounded-sm shadow-2xs whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-bronze" />
                <span>Download {filteredPhotos.length} Photos (ZIP)</span>
              </button>
            )}
          </div>
        </div>

        {/* 04: Photo Grid or Empty State */}
        {photos.length === 0 ? (
          /* State when event currently has 0 photos uploaded (e.g. freshly created event 52630) */
          <div className="py-16 sm:py-24 text-center bg-beige/40 border border-bordergray/70 rounded-sm p-8 sm:p-12 space-y-6 max-w-3xl mx-auto shadow-sm">
            <div className="w-16 h-16 mx-auto rounded-full bg-bronze/10 border border-bronze/30 text-bronze flex items-center justify-center">
              <Clock className="w-7 h-7" />
            </div>

            <div className="space-y-3">
              <span className="text-[10px] sm:text-[11px] font-sans uppercase tracking-[0.25em] text-bronze font-semibold block">
                Gallery Processing
              </span>
              <h3 className="font-serif text-3xl sm:text-4xl text-charcoal font-light">
                Photographs Are Being Curated
              </h3>
              <p className="text-warmgray text-xs sm:text-sm font-light max-w-lg mx-auto leading-relaxed">
                The photography crew is currently editing and uploading high-resolution moments for{" "}
                <span className="text-charcoal font-medium">{eventData.name}</span>. Public highlights
                will appear here as soon as they are published.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsSelfieModalOpen(true)}
                className="inline-flex items-center space-x-2 px-6 py-3.5 bg-charcoal text-ivory text-xs uppercase tracking-[0.2em] font-medium hover:bg-bronze transition-colors shadow-md"
              >
                <Camera className="w-4 h-4 text-bronze" />
                <span>Upload Selfie Now for Instant Matching</span>
              </button>
              <p className="text-[11px] text-warmgray font-light mt-2.5">
                Registering your selfie early will automatically match your private photos as soon as
                they go live.
              </p>
            </div>
          </div>
        ) : filteredPhotos.length === 0 ? (
          /* State when photos exist in the event, but current tab/filter has 0 matches */
          <div className="py-20 text-center space-y-4 bg-beige/30 border border-bordergray/60 rounded-sm p-8">
            <div className="w-12 h-12 mx-auto rounded-full bg-bronze/10 text-bronze flex items-center justify-center">
              <Eye className="w-6 h-6" />
            </div>
            <h4 className="font-serif text-2xl text-charcoal font-light">
              No Photographs in this View
            </h4>
            <p className="text-warmgray text-xs sm:text-sm font-light max-w-md mx-auto">
              {activeFilter === "matched"
                ? "No face matches were found with the provided selfie. Try uploading a clearer, front-facing selfie with good lighting."
                : "No photographs match the current filter or search criteria."}
            </p>
            {activeFilter === "matched" && (
              <button
                type="button"
                onClick={() => setIsSelfieModalOpen(true)}
                className="inline-flex items-center space-x-2 px-5 py-2.5 bg-bronze text-ivory text-xs uppercase tracking-widest font-medium hover:bg-bronze-dark transition-colors"
              >
                <Camera className="w-4 h-4" />
                <span>Upload Another Angle</span>
              </button>
            )}
          </div>
        ) : (
          /* Active Photos Grid (Max 50 images per page) */
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
              {displayedPhotos.map((item, indexOnPage) => {
                // Calculate absolute index in filteredPhotos for lightbox navigation
                const absoluteIndex = (currentPage - 1) * PAGE_SIZE + indexOnPage;
                return (
                  <PhotoCard
                    key={item.photo.id || absoluteIndex}
                    item={item}
                    sessionId={sessionId}
                    onSelect={() => setLightboxItemIndex(absoluteIndex)}
                  />
                );
              })}
            </div>

            {/* Pagination Controls (Max 50 per page) */}
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalFilteredCount}
              pageSize={PAGE_SIZE}
              onPageChange={handlePageChange}
              isLoading={isPageLoading}
            />
          </>
        )}
      </main>

      {/* 05: Selfie Upload & Consent Modal */}
      <SelfieUploadModal
        isOpen={isSelfieModalOpen}
        eventId={canonicalEventId}
        onClose={() => setIsSelfieModalOpen(false)}
        onSearchSuccess={handleSearchSuccess}
      />

      {/* 06: Full-Screen Photo Lightbox */}
      {lightboxItemIndex !== null && (
        <PhotoLightbox
          items={filteredPhotos}
          currentIndex={lightboxItemIndex}
          sessionId={sessionId}
          onClose={() => setLightboxItemIndex(null)}
          onNavigate={(index) => setLightboxItemIndex(index)}
        />
      )}

      {/* 07: Bulk Download Progress Modal */}
      <BulkDownloadProgressModal
        isOpen={isBulkDownloadModalOpen}
        progress={bulkProgress}
        isComplete={isBulkComplete}
        error={bulkError}
        onCancel={handleCancelBulkDownload}
        onClose={() => setIsBulkDownloadModalOpen(false)}
      />

      {/* 08: Cinigama Standard Footer */}
      <Footer />
    </div>
  );
}

export default function GetYourPhotosPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-ivory flex items-center justify-center">
          <div className="text-center space-y-3">
            <div className="w-10 h-10 border-2 border-bronze border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs uppercase font-sans tracking-[0.25em] text-bronze font-semibold">
              Loading Cinigama Portal...
            </p>
          </div>
        </div>
      }
    >
      <GetYourPhotosContent />
    </Suspense>
  );
}
