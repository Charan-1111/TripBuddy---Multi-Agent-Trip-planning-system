"use client";

import type { CurrencyCode, StudioTab, Trip } from "./types";
import { computeTripTotals, formatMoney } from "./data";
import { DestinationBannerSvg } from "./Artwork";
import { ItineraryTab } from "./ItineraryTab";
import { FlightsStaysTab } from "./FlightsStaysTab";
import { GroupPlanTab } from "./GroupPlanTab";
import { SplitExpensesTab } from "./SplitExpensesTab";

interface TripStudioViewProps {
  trip: Trip;
  studioTab: StudioTab;
  onSwitchStudioTab: (tab: StudioTab) => void;
  activeDayIndex: number;
  onSelectDay: (idx: number) => void;
  selectedStopId: string;
  onSelectStop: (id: string) => void;
  currency: CurrencyCode;
  onSaveTrip: () => void;
  onAddDay: () => void;
  onOpenAddStopModal: () => void;
  onQuickRefine: (instruction: string) => void;
  onToggleStopBooked: (dayIdx: number, stopId: string) => void;
  onMoveStop: (dayIdx: number, stopId: string, dir: -1 | 1) => void;
  onDeleteStop: (dayIdx: number, stopId: string) => void;
  onOpenFlightDrawer: () => void;
  onOpenStayDrawer: () => void;
  onPhase2Notice: (label: string) => void;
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
  onSaveTrip,
  onAddDay,
  onOpenAddStopModal,
  onQuickRefine,
  onToggleStopBooked,
  onMoveStop,
  onDeleteStop,
  onOpenFlightDrawer,
  onOpenStayDrawer,
  onPhase2Notice,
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

  const tabs: { id: StudioTab; label: string; badge?: string }[] = [
    { id: "itinerary", label: "Itinerary & Map" },
    { id: "flights", label: "Flights & Stays" },
    { id: "group", label: "Group Plan" },
    { id: "split", label: "Split Expenses", badge: "Phase 2 Beta" },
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
                <span className="opacity-80">{trip.dateRange}</span>
              </div>
              <h1 className="font-serif-display text-2xl sm:text-3xl font-bold mt-1 mb-0">
                {trip.title}
              </h1>
            </div>

            <div className="flex items-center gap-2">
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
            </div>
          </div>
        </div>

        <div className="tb-studio-bar">
          <div className="flex items-center gap-4">
            <div>
              <div className="text-10 font-mono-num uppercase text-muted">
                Live Total Estimate
              </div>
              <div className="text-lg font-mono-num font-bold text-accent">
                {formatMoney(totals.grandTotalInr, currency)}
              </div>
            </div>
            <span className="hidden sm:inline text-xs text-muted font-mono-num">
              ({trip.depCityCode} → {trip.arrCityCode} · {totals.travelers}p)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSaveTrip}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border transition bg-subtle border-warm text-primary hover:border-strong"
            >
              Save to My Trips
            </button>
            <button
              type="button"
              onClick={() => onSwitchStudioTab("group")}
              className="btn-primary px-4 py-2 rounded-xl text-xs"
            >
              Invite Group
            </button>
          </div>
        </div>
      </section>

      {/* Studio Sub-tabs */}
      <div className="tb-studio-tabs" role="tablist" aria-label="Trip Studio Sections">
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
            selectedStopId={selectedStopId}
            onSelectStop={onSelectStop}
            onToggleStopBooked={onToggleStopBooked}
            onMoveStop={onMoveStop}
            onDeleteStop={onDeleteStop}
            currency={currency}
          />
        )}

        {studioTab === "flights" && (
          <FlightsStaysTab
            trip={trip}
            currency={currency}
            onOpenFlightDrawer={onOpenFlightDrawer}
            onOpenStayDrawer={onOpenStayDrawer}
            onPhase2Notice={onPhase2Notice}
          />
        )}

        {studioTab === "group" && (
          <GroupPlanTab
            trip={trip}
            onInviteFriend={onInviteFriend}
            onCopyInviteLink={onCopyInviteLink}
            onVoteConsensus={onVoteConsensus}
            onToggleConsensusLock={onToggleConsensusLock}
            onOpenCreatePollModal={onOpenCreatePollModal}
            onVotePoll={onVotePoll}
          />
        )}

        {studioTab === "split" && (
          <SplitExpensesTab
            trip={trip}
            currency={currency}
            onOpenLogExpenseModal={onOpenLogExpenseModal}
            onDeleteExpense={onDeleteExpense}
            onToggleSettled={onToggleSettled}
          />
        )}
      </div>
    </div>
  );
}
