"use client";

import { useState } from "react";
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
  onOpenApiInspector: () => void;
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
  onOpenApiInspector,
  onModifyIntentField,
  onAddDay,
  onOpenAddStopModal,
  onQuickRefine,
  onQuickRefineAi,
  onToggleStopBooked,
  onMoveStop,
  onDeleteStop,
  onToggleRecommendation,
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
    (totals.hasFlightTotal || totals.hasStayTotal
      ? formatMoney(totals.grandTotalInr, currency)
      : totals.stopsTotalInr > 0
        ? formatMoney(totals.stopsTotalInr, currency)
        : "Estimate N/A");

  const [bookingsSubTab, setBookingsSubTab] = useState<BookingsSubTab>("flights");
  const [collaborateSubTab, setCollaborateSubTab] =
    useState<CollaborateSubTab>("group");

  const tabs: { id: StudioTab; label: string; badge?: string }[] = [
    { id: "itinerary", label: "Itinerary & Map" },
    { id: "bookings", label: "Flights & Stays" },
    {
      id: "brief",
      label: "AI Full Brief",
      badge: trip.rawAnswer ? "Markdown" : undefined,
    },
    { id: "collaborate", label: "Collaborate & Split" },
  ];

  return (
    <div className="tb-container tb-studio-page animate-in">
      {/* Trip Hero Card */}
      <section className="card-tactile rounded-3xl overflow-hidden">
        <div className="tb-studio-banner-art">
          <DestinationBannerSvg variant={trip.artwork} />
          <div className="tb-studio-banner-scrim" />
          <div className="tb-studio-banner-overlay">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-11 font-mono-num">
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-xs">
                  {trip.locationLabel} · {trip.days.length} Days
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
            {totals.hasFlightTotal || totals.hasStayTotal ? (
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
              onClick={onOpenApiInspector}
              className="px-3 py-2 rounded-xl bg-subtle border border-warm hover:border-strong text-xs font-mono-num font-bold text-primary transition"
            >
              Inspect API
            </button>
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
        className="tb-studio-tabs"
        role="tablist"
        aria-label="Trip Studio Sections"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={studioTab === tab.id}
            onClick={() => onSwitchStudioTab(tab.id)}
            className={`tb-studio-tab-btn ${studioTab === tab.id ? "is-active" : ""}`}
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
      <div>
        {studioTab === "itinerary" && (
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
            currency={currency}
          />
        )}

        {studioTab === "bookings" && (
          <VerticalSectionTabs
            ariaLabel="Flights and Stays"
            activeTab={bookingsSubTab}
            onSelectTab={setBookingsSubTab}
            tabs={[
              {
                id: "flights",
                label: "Flights",
                subtitle: "Status & transit",
                icon: <PlaneIcon className="w-4 h-4" />,
              },
              {
                id: "stays",
                label: "Stays",
                subtitle: trip.hotelResultsText
                  ? "Hotel research"
                  : `${trip.stayOptions.length} stay options`,
                icon: <StayIcon className="w-4 h-4" />,
              },
            ]}
          >
            {bookingsSubTab === "flights" ? (
              <FlightsTab
                trip={trip}
                currency={currency}
                onOpenFlightDrawer={onOpenFlightDrawer}
                onPhase2Notice={onPhase2Notice}
              />
            ) : (
              <StaysTab
                trip={trip}
                currency={currency}
                onOpenStayDrawer={onOpenStayDrawer}
                onSelectStay={onSelectStay}
              />
            )}
          </VerticalSectionTabs>
        )}

        {studioTab === "brief" && (
          <BriefTab trip={trip} onCopyMarkdown={onCopyMarkdown} />
        )}

        {studioTab === "collaborate" && (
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
  );
}
