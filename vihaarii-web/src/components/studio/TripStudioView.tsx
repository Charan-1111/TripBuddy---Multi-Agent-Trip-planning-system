"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type {
  BookingsSubTab,
  CollaborateSubTab,
  CurrencyCode,
  StudioTab,
  Trip,
} from "./types";
import { computeTripTotals, formatMoney } from "./data";
import { formatCurrencyAmount } from "../../utils/travelIntent";
import {
  DestinationBannerSvg,
  PlaneIcon,
  ReceiptIcon,
  StayIcon,
  UsersIcon,
} from "./Artwork";
import { ItineraryTab } from "./ItineraryTab";
import { FlightsTab, StaysTab } from "./FlightsStaysTab";
import { BriefTab } from "./BriefTab";
import { GroupPlanTab } from "./GroupPlanTab";
import { SplitExpensesTab } from "./SplitExpensesTab";
import { TravelIntentSummary } from "./TravelIntentSummary";
import { VerticalSectionTabs } from "./VerticalSectionTabs";

interface TripStudioViewProps {
  trip: Trip;
  studioTab: StudioTab;
  onSwitchStudioTab: (tab: StudioTab) => void;
  activeDayIndex: number;
  onSelectDay: (idx: number) => void;
  selectedStopId: string;
  onSelectStop: (id: string) => void;
  currency: CurrencyCode;
  isBusy: boolean;
  onSaveTrip: () => void;
  onModifyIntentField: (
    field: string,
    value: string,
    currency?: string | null,
  ) => void;
  onAddDay: () => void;
  onOpenAddStopModal: () => void;
  onQuickRefine: (instruction: string) => void;
  onQuickRefineAi: (instruction: string) => void;
  onToggleStopBooked: (dayIdx: number, stopId: string) => void;
  onMoveStop: (dayIdx: number, stopId: string, dir: -1 | 1) => void;
  onDeleteStop: (dayIdx: number, stopId: string) => void;
  onToggleRecommendation: (recId: string) => void;
  onOptimizeDay: (dayIndex: number) => void;
  onMergeStopCoords: (
    tripId: string,
    coordsByStopId: Record<string, { lat: number; lng: number; resolvedName?: string }>,
  ) => void;
  onOpenFlightDrawer: () => void;
  onOpenStayDrawer: () => void;
  onSelectStay: (stayId: string) => void;
  onPhase2Notice: (label: string) => void;
  onCopyMarkdown: (md: string) => void;
  onInviteFriend: (name: string) => void;
  onCopyInviteLink: () => void;
  onVoteConsensus: (itemId: string, vote: "up" | "down") => void;
  onToggleConsensusLock: (itemId: string) => void;
  onOpenCreatePollModal: () => void;
  onVotePoll: (pollId: string, optionId: string) => void;
  onOpenLogExpenseModal: () => void;
  onDeleteExpense: (expenseId: string) => void;
  onToggleSettled: (key: string) => void;
}

export function TripStudioView({
  trip,
  studioTab,
  onSwitchStudioTab,
  activeDayIndex,
  onSelectDay,
  selectedStopId,
  onSelectStop,
  currency,
  isBusy,
  onSaveTrip,
  onModifyIntentField,
  onAddDay,
  onOpenAddStopModal,
  onQuickRefine,
  onQuickRefineAi,
  onToggleStopBooked,
  onMoveStop,
  onDeleteStop,
  onToggleRecommendation,
  onOptimizeDay,
  onMergeStopCoords,
  onOpenFlightDrawer,
  onOpenStayDrawer,
  onSelectStay,
  onPhase2Notice,
  onCopyMarkdown,
  onInviteFriend,
  onCopyInviteLink,
  onVoteConsensus,
  onToggleConsensusLock,
  onOpenCreatePollModal,
  onVotePoll,
  onOpenLogExpenseModal,
  onDeleteExpense,
  onToggleSettled,
}: TripStudioViewProps) {
  const totals = computeTripTotals(trip);
  const formattedApiEst =
    trip.apiEstimatedTotal !== undefined && trip.apiEstimatedTotal !== null
      ? formatCurrencyAmount(
          trip.apiEstimatedTotal,
          trip.itineraryCurrency ?? currency,
        )
      : null;

  const displayTotalLabel =
    formattedApiEst ??
    (trip.budgetAssessment !== undefined ? "Total unknown" : totals.hasFlightTotal || totals.hasStayTotal
      ? formatMoney(totals.grandTotalInr, currency)
      : totals.stopsTotalInr > 0
        ? formatMoney(totals.stopsTotalInr, currency)
        : "Estimate N/A");

  const [bookingsSubTab, setBookingsSubTab] = useState<BookingsSubTab>("flights");
  const [collaborateSubTab, setCollaborateSubTab] =
    useState<CollaborateSubTab>("group");
  const [tabDir, setTabDir] = useState<1 | -1>(1);
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasInitializedTabBarRef = useRef(false);
  const [tabIndicator, setTabIndicator] = useState<{
    left: number;
    width: number;
    visible: boolean;
    ready: boolean;
  }>({ left: 0, width: 0, visible: false, ready: false });

  const tabOrder: StudioTab[] = ["itinerary", "bookings", "brief", "collaborate"];
  const handleStudioTabClick = (nextTab: StudioTab) => {
    const prevIdx = tabOrder.indexOf(effectiveStudioTab);
    const nextIdx = tabOrder.indexOf(nextTab);
    setTabDir(nextIdx >= prevIdx ? 1 : -1);
    onSwitchStudioTab(nextTab);
    tabBtnRefs.current[nextTab]?.scrollIntoView?.({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  };

  const hasFlightSection = Boolean(
    trip.flightOptions.length > 0 ||
      trip.flightResults ||
      trip.legacyFlightResultsText ||
      isBusy,
  );
  const hasHotelSection = Boolean(
    trip.stayOptions.length > 0 ||
      trip.hotelResults ||
      trip.legacyHotelResultsText ||
      isBusy,
  );
  const hasBookingsSection = hasFlightSection || hasHotelSection;

  const effectiveStudioTab: StudioTab =
    studioTab === "bookings" && !hasBookingsSection ? "itinerary" : studioTab;

  const effectiveBookingsSubTab: BookingsSubTab =
    bookingsSubTab === "flights" && !hasFlightSection && hasHotelSection
      ? "stays"
      : bookingsSubTab === "stays" && !hasHotelSection && hasFlightSection
        ? "flights"
        : bookingsSubTab;

  const bookingsTabs = [
    ...(hasFlightSection
      ? [
          {
            id: "flights" as const,
            label: "Flights",
            subtitle:
              trip.flightResults?.status === "SUCCESS" ||
              trip.flightResults?.status === "PARTIAL_SUCCESS"
                ? `${trip.flightResults.results.length} flight status`
                : trip.flightResults?.status === "FAILED"
                  ? "Provider notice"
                  : "Status & transit",
            icon: <PlaneIcon className="w-4 h-4" />,
          },
        ]
      : []),
    ...(hasHotelSection
      ? [
          {
            id: "stays" as const,
            label: "Stays",
            subtitle: trip.hotelResults
              ? trip.hotelResults.status === "FAILED"
                ? "Provider notice"
                : `${trip.hotelResults.results.length} research results`
              : trip.legacyHotelResultsText
                ? "Hotel research"
                : `${trip.stayOptions.length} stay options`,
            icon: <StayIcon className="w-4 h-4" />,
          },
        ]
      : []),
  ];

  const tabs: { id: StudioTab; label: string; badge?: string }[] = [
    { id: "itinerary", label: "Itinerary & Map" },
    ...(hasBookingsSection
      ? [
          {
            id: "bookings" as const,
            label:
              hasFlightSection && !hasHotelSection
                ? "Flights"
                : !hasFlightSection && hasHotelSection
                  ? "Stays"
                  : "Flights & Stays",
          },
        ]
      : []),
    {
      id: "brief",
      label: "AI Full Brief",
      badge: trip.rawAnswer ? "Markdown" : undefined,
    },
    { id: "collaborate", label: "Collaborate & Split" },
  ];

  const syncTabIndicator = useCallback(() => {
    const activeBtn = tabBtnRefs.current[effectiveStudioTab];
    if (!activeBtn || activeBtn.offsetWidth === 0) return;
    const isAlreadyInitialized = hasInitializedTabBarRef.current;
    setTabIndicator({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      visible: true,
      ready: isAlreadyInitialized,
    });
    if (!isAlreadyInitialized) {
      hasInitializedTabBarRef.current = true;
      requestAnimationFrame(() => {
        setTabIndicator((prev) =>
          prev.ready ? prev : { ...prev, ready: true },
        );
      });
    }
  }, [effectiveStudioTab]);

  useLayoutEffect(() => {
    syncTabIndicator();
  }, [syncTabIndicator, tabs.length, hasFlightSection, hasHotelSection]);

  useEffect(() => {
    const listEl = tabListRef.current;
    if (!listEl || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", syncTabIndicator);
      return () => window.removeEventListener("resize", syncTabIndicator);
    }
    const ro = new ResizeObserver(syncTabIndicator);
    ro.observe(listEl);
    return () => ro.disconnect();
  }, [syncTabIndicator]);

  return (
    <div className="tb-container tb-studio-page">
      {/* Trip Hero Card */}
      <section className="card-tactile rounded-3xl overflow-hidden">
        <div className="tb-studio-banner-art">
          <DestinationBannerSvg variant={trip.artwork} />
          <div className="tb-studio-banner-scrim" />
          <div className="tb-studio-banner-overlay">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-11 font-mono-num">
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-xs">
                  {trip.days.length > 0
                    ? `${trip.locationLabel} · ${trip.days.length} Days`
                    : `${trip.locationLabel} · Research Draft`}
                </span>
                {trip.apiSource && (
                  <span className="px-2.5 py-0.5 rounded-full bg-accent-pill font-bold">
                    {trip.apiSource}
                    {trip.llmCalls ? ` · ${trip.llmCalls} LLM calls` : ""}
                  </span>
                )}
                <span className="opacity-80">{trip.dateRange}</span>
              </div>
              <h1 className="font-serif-display text-2xl sm:text-3xl font-bold mt-1 mb-0">
                {trip.title}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <div className="tb-avatar-stack">
                {trip.squad.map((m) => (
                  <span
                    key={m.id}
                    title={m.name}
                    className="tb-avatar-circle"
                    style={{ backgroundColor: m.color }}
                  >
                    {m.initials}
                  </span>
                ))}
              </div>
              <div className="text-right">
                <div className="text-10 font-mono-num uppercase opacity-80">
                  Estimated Total
                </div>
                <div
                  className="font-mono-num text-xl sm:text-2xl font-bold"
                  style={{ color: "#F48361" }}
                >
                  {displayTotalLabel}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="tb-studio-bar">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-secondary">
            <span className="px-2.5 py-1 rounded-full bg-subtle font-semibold text-primary">
              {trip.travelerMode} ({totals.travelers}p)
            </span>
            {trip.budgetAssessment === undefined && (totals.hasFlightTotal || totals.hasStayTotal) ? (
              <span className="font-mono-num">
                Flights {formatMoney(totals.flightTotalInr, currency)} · Stay{" "}
                {formatMoney(totals.stayTotalInr, currency)} · Activities{" "}
                {formatMoney(totals.stopsTotalInr, currency)}
              </span>
            ) : (
              <span className="text-xs text-muted">
                Edit requirements below or refine any day conversationally.
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSaveTrip}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                trip.saved
                  ? "bg-teal-soft border-[var(--accent-teal)]"
                  : "bg-subtle border-warm text-primary hover:border-strong"
              }`}
            >
              {trip.saved ? "✓ Saved in My Trips" : "Save to My Trips"}
            </button>
            <button
              type="button"
              onClick={() => onSwitchStudioTab("collaborate")}
              className="btn-primary px-4 py-2 rounded-xl text-xs"
            >
              Collaborate &amp; Split
            </button>
          </div>
        </div>
      </section>

      {/* Validated Backend Travel Intent Summary (Editable, collapsed by default) */}
      {trip.travelIntent && (
        <TravelIntentSummary
          intent={trip.travelIntent}
          missingFields={[]}
          estimatedTotalCost={trip.apiEstimatedTotal}
          itineraryCurrency={trip.itineraryCurrency}
          isBusy={isBusy}
          onModifyField={onModifyIntentField}
          defaultExpanded={false}
          compactWhenCollapsed={true}
        />
      )}

      {/* Studio Sub-tabs */}
      <div
        ref={tabListRef}
        className="tb-studio-tabs no-scrollbar"
        role="tablist"
        aria-label="Trip Studio Sections"
      >
        <div
          aria-hidden="true"
          className={`tb-studio-tab-indicator ${tabIndicator.ready ? "is-ready" : ""}`}
          style={{
            width: tabIndicator.width,
            transform: `translate3d(${tabIndicator.left}px, 0, 0)`,
            opacity: tabIndicator.visible ? 1 : 0,
          }}
        />
        {tabs.map((tab) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabBtnRefs.current[tab.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={effectiveStudioTab === tab.id}
            onClick={() => handleStudioTabClick(tab.id)}
            className={`tb-studio-tab-btn chip-press ${effectiveStudioTab === tab.id ? "is-active" : ""}`}
          >
            <span>{tab.label}</span>
            {tab.badge && (
              <span className="text-10 font-mono-num px-2 py-0.5 rounded-full bg-teal-soft">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="tb-tab-stage">
        <div
          key={effectiveStudioTab}
          className={tabDir > 0 ? "subtab-enter-right" : "subtab-enter-left"}
        >
        {effectiveStudioTab === "itinerary" && (
          <ItineraryTab
            trip={trip}
            activeDayIndex={activeDayIndex}
            onSelectDay={onSelectDay}
            onAddDay={onAddDay}
            onOpenAddStopModal={onOpenAddStopModal}
            onQuickRefine={onQuickRefine}
            onQuickRefineAi={onQuickRefineAi}
            selectedStopId={selectedStopId}
            onSelectStop={onSelectStop}
            onToggleStopBooked={onToggleStopBooked}
            onMoveStop={onMoveStop}
            onDeleteStop={onDeleteStop}
            onToggleRecommendation={onToggleRecommendation}
            onOptimizeDay={onOptimizeDay}
            onMergeStopCoords={onMergeStopCoords}
            hasBookingsSection={hasBookingsSection}
            onViewBookings={() => handleStudioTabClick("bookings")}
            currency={currency}
          />
        )}

        {effectiveStudioTab === "bookings" && hasBookingsSection && (
          <VerticalSectionTabs
            ariaLabel="Flights and Stays"
            activeTab={effectiveBookingsSubTab}
            onSelectTab={setBookingsSubTab}
            tabs={bookingsTabs}
          >
            {effectiveBookingsSubTab === "flights" ? (
              <FlightsTab
                trip={trip}
                currency={currency}
                isLoading={isBusy}
                onOpenFlightDrawer={onOpenFlightDrawer}
                onPhase2Notice={onPhase2Notice}
              />
            ) : (
              <StaysTab
                trip={trip}
                currency={currency}
                isLoading={isBusy}
                onOpenStayDrawer={onOpenStayDrawer}
                onSelectStay={onSelectStay}
              />
            )}
          </VerticalSectionTabs>
        )}

        {effectiveStudioTab === "brief" && (
          <BriefTab trip={trip} onCopyMarkdown={onCopyMarkdown} />
        )}

        {effectiveStudioTab === "collaborate" && (
          <VerticalSectionTabs
            ariaLabel="Collaboration and Split Expenses"
            activeTab={collaborateSubTab}
            onSelectTab={setCollaborateSubTab}
            tabs={[
              {
                id: "group",
                label: "Group Plan",
                subtitle: `${trip.squad.length} travelers · ${trip.polls.length} ${trip.polls.length === 1 ? "poll" : "polls"}`,
                icon: <UsersIcon className="w-4 h-4" />,
              },
              {
                id: "split",
                label: "Split Expenses",
                subtitle: `${trip.expenses.length} ${trip.expenses.length === 1 ? "expense" : "expenses"} logged`,
                badge: "Beta",
                icon: <ReceiptIcon className="w-4 h-4" />,
              },
            ]}
          >
            {collaborateSubTab === "group" ? (
              <GroupPlanTab
                trip={trip}
                onInviteFriend={onInviteFriend}
                onCopyInviteLink={onCopyInviteLink}
                onVoteConsensus={onVoteConsensus}
                onToggleConsensusLock={onToggleConsensusLock}
                onOpenCreatePollModal={onOpenCreatePollModal}
                onVotePoll={onVotePoll}
              />
            ) : (
              <SplitExpensesTab
                trip={trip}
                currency={currency}
                onOpenLogExpenseModal={onOpenLogExpenseModal}
                onDeleteExpense={onDeleteExpense}
                onToggleSettled={onToggleSettled}
              />
            )}
          </VerticalSectionTabs>
        )}
        </div>
      </div>
    </div>
  );
}
