"use client";

import type { CommunityFilter, CommunityReview, RecommendedPlace } from "./types";
import { SearchIcon } from "./Artwork";

interface CommunityViewProps {
  reviews: CommunityReview[];
  filter: CommunityFilter;
  onFilterChange: (f: CommunityFilter) => void;
  search: string;
  onSearchChange: (q: string) => void;
  onOpenReviewModal: () => void;
  onAddPlaceToTrip: (place: RecommendedPlace) => void;
  onToggleHelpful: (reviewId: string) => void;
  onCloneItinerary: (review: CommunityReview) => void;
}

const FILTERS: CommunityFilter[] = ["All", "Beaches", "Culture", "Mountains"];

export function CommunityView({
  reviews,
  filter,
  onFilterChange,
  search,
  onSearchChange,
  onOpenReviewModal,
  onAddPlaceToTrip,
  onToggleHelpful,
  onCloneItinerary,
}: CommunityViewProps) {
  const query = search.trim().toLowerCase();
  const visibleReviews = reviews.filter((rev) => {
    const matchesFilter = filter === "All" || rev.vibe === filter;
    if (!matchesFilter) return false;
    if (!query) return true;
    return (
      rev.destination.toLowerCase().includes(query) ||
      rev.title.toLowerCase().includes(query) ||
      rev.story.toLowerCase().includes(query) ||
      rev.recommended.some((r) => r.name.toLowerCase().includes(query))
    );
  });

  return (
    <div className="tb-container py-8 space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="tb-eyebrow text-teal">Traveler Dispatches</p>
          <h1 className="tb-h1-page">Community Reviews &amp; Gems</h1>
        </div>
        <button
          type="button"
          onClick={onOpenReviewModal}
          className="btn-primary px-5 py-3 rounded-2xl text-xs sm:text-sm self-start sm:self-auto shadow-md"
        >
          + Share Your Trip Review
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onFilterChange(cat)}
              className={`chip-press px-4 py-1.5 rounded-full text-xs font-bold border transition ${
                filter === cat
                  ? "btn-primary border-transparent"
                  : "bg-surface border-warm text-secondary hover:text-primary"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <span className="tb-search-icon text-muted">
            <SearchIcon className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search places or cities..."
            className="input-tactile w-full rounded-2xl pl-10 pr-4 py-2 text-xs sm:text-sm"
          />
        </div>
      </div>

      {visibleReviews.length === 0 ? (
        <div className="card-tactile rounded-3xl p-8 text-center text-secondary text-sm">
          No community dispatches match “{search}”. Try clearing the filter or search query.
        </div>
      ) : (
        <div className="tb-two-col">
          {visibleReviews.map((rev) => (
            <article
              key={rev.id}
              className="card-tactile card-hover-lift rounded-3xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-full btn-primary text-xs font-bold flex items-center justify-center shrink-0">
                      {rev.initials}
                    </span>
                    <div>
                      <div className="font-bold text-sm">{rev.author}</div>
                      <div className="text-11 font-mono-num text-muted">
                        {rev.destination} · {rev.dateLabel}
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-amber-soft font-mono-num text-xs font-bold">
                    ★ {rev.rating.toFixed(1)}
                  </span>
                </div>

                <div>
                  <h3 className="font-serif-display font-bold text-xl text-primary m-0">
                    {rev.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-secondary mt-1 mb-0 leading-relaxed">
                    {rev.story}
                  </p>
                </div>

                {rev.recommended.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <div className="text-10 font-mono-num font-bold uppercase tracking-wider text-muted">
                      Recommended Places
                    </div>
                    {rev.recommended.map((place) => (
                      <div
                        key={place.name}
                        className="p-3 rounded-2xl bg-subtle/60 border border-warm flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-xs sm:text-sm text-primary truncate">
                            {place.name}
                          </div>
                          <div className="text-xs text-secondary truncate">
                            💡 {place.tip}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddPlaceToTrip(place)}
                          className="px-3 py-1.5 rounded-xl bg-accent-soft text-xs font-bold border-0 shrink-0 hover:bg-[var(--accent-primary)] hover:text-white transition"
                        >
                          + Add to My Trip
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-warm flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onToggleHelpful(rev.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    rev.userMarkedHelpful
                      ? "bg-teal-soft border-[var(--accent-teal)]"
                      : "bg-subtle border-warm text-secondary hover:text-primary"
                  }`}
                >
                  Helpful ({rev.helpfulCount})
                </button>
                <button
                  type="button"
                  onClick={() => onCloneItinerary(rev)}
                  className="text-xs font-bold text-accent bg-transparent border-0 p-0 hover:underline"
                >
                  Clone Itinerary →
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
