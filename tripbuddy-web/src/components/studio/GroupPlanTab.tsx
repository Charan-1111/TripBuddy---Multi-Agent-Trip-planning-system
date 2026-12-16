"use client";

import { useState } from "react";
import type { Trip } from "./types";

interface GroupPlanTabProps {
  trip: Trip;
  onInviteFriend: (name: string) => void;
  onCopyInviteLink: () => void;
  onVoteConsensus: (itemId: string, vote: "up" | "down") => void;
  onToggleConsensusLock: (itemId: string) => void;
  onOpenCreatePollModal: () => void;
  onVotePoll: (pollId: string, optionId: string) => void;
}

export function GroupPlanTab({
  trip,
  onInviteFriend,
  onCopyInviteLink,
  onVoteConsensus,
  onToggleConsensusLock,
  onOpenCreatePollModal,
  onVotePoll,
}: GroupPlanTabProps) {
  const [friendName, setFriendName] = useState("");

  function submitInvite() {
    const trimmed = friendName.trim();
    if (!trimmed) return;
    onInviteFriend(trimmed);
    setFriendName("");
  }

  return (
    <div className="space-y-6">
      {/* Travel Squad */}
      <div className="card-tactile rounded-3xl p-5 space-y-4">
        <h3 className="font-serif-display font-bold text-xl m-0">
          Travel Squad ({trip.squad.length})
        </h3>
        <div className="flex flex-wrap gap-2">
          {trip.squad.map((m) => (
            <span
              key={m.id}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-canvas border border-warm text-xs font-bold"
            >
              <span
                className="w-6 h-6 rounded-full text-white text-10 font-bold flex items-center justify-center"
                style={{ backgroundColor: m.color }}
              >
                {m.initials}
              </span>
              <span>{m.name}</span>
            </span>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitInvite();
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={friendName}
            onChange={(e) => setFriendName(e.target.value)}
            placeholder="Friend's name..."
            className="input-tactile rounded-xl px-3.5 py-2 text-xs sm:text-sm"
            style={{ width: 190 }}
          />
          <button type="submit" className="btn-primary px-4 py-2 rounded-xl text-xs">
            + Invite Friend
          </button>
          <button
            type="button"
            onClick={onCopyInviteLink}
            className="px-4 py-2 rounded-xl bg-subtle border border-warm text-xs font-bold text-primary hover:border-strong transition"
          >
            🔗 Copy Invite Link
          </button>
        </form>
      </div>

      {/* Group Consensus Board */}
      <div className="space-y-3">
        <h3 className="font-serif-display font-bold text-xl m-0">
          Group Consensus Board
        </h3>

        <div className="space-y-3">
          {trip.consensus.map((item) => {
            const pct = Math.min(
              100,
              Math.round((item.upvotes / Math.max(1, trip.squad.length)) * 100),
            );
            return (
              <div
                key={item.id}
                className="card-tactile rounded-2xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="px-2.5 py-0.5 rounded-full text-10 font-bold uppercase bg-teal-soft">
                      {item.kind}
                    </span>
                    <div className="font-bold text-sm sm:text-base text-primary mt-1">
                      {item.title}
                    </div>
                    <div className="text-xs text-muted">{item.subtitle}</div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onVoteConsensus(item.id, "up")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                        item.userVote === "up"
                          ? "btn-primary border-transparent"
                          : "bg-subtle border-warm text-secondary hover:text-primary"
                      }`}
                    >
                      👍 {item.upvotes}
                    </button>
                    <button
                      type="button"
                      onClick={() => onVoteConsensus(item.id, "down")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                        item.userVote === "down"
                          ? "btn-primary border-transparent"
                          : "bg-subtle border-warm text-secondary hover:text-primary"
                      }`}
                    >
                      👎 {item.downvotes}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleConsensusLock(item.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs border transition ${
                        item.locked
                          ? "bg-teal-soft border-[var(--accent-teal)]"
                          : "bg-subtle border-warm text-secondary hover:text-primary"
                      }`}
                      title={item.locked ? "Unlock Choice" : "Lock Choice"}
                      aria-label={item.locked ? "Unlock Choice" : "Lock Choice"}
                    >
                      🔒
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>Consensus</span>
                    <span className="font-mono-num font-bold text-primary">{pct}%</span>
                  </div>
                  <div className="tb-progress-track">
                    <div
                      className="tb-progress-fill"
                      style={{ width: `${pct}%`, backgroundColor: "var(--accent-teal)" }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Group Polls */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-serif-display font-bold text-xl m-0">
            Quick Group Polls
          </h3>
          <button
            type="button"
            onClick={onOpenCreatePollModal}
            className="text-xs font-bold text-accent bg-transparent border-0 p-0 hover:underline"
          >
            + Create Poll
          </button>
        </div>

        <div className="tb-two-col">
          {trip.polls.map((poll) => {
            const totalVotes = poll.options.reduce((sum, o) => sum + o.votes, 0);
            return (
              <div key={poll.id} className="card-tactile rounded-2xl p-4 space-y-2.5">
                <div className="font-bold text-sm text-primary">{poll.question}</div>
                <div className="space-y-2">
                  {poll.options.map((opt) => {
                    const pct =
                      totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                    const isSelected = poll.votedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onVotePoll(poll.id, opt.id)}
                        className={`tb-poll-option ${isSelected ? "is-selected" : ""}`}
                      >
                        <div
                          className="tb-poll-option-bar"
                          style={{ width: `${pct}%` }}
                        />
                        <span className="relative z-10 font-semibold text-xs text-primary">
                          {isSelected ? "✓ " : ""}
                          {opt.label}
                        </span>
                        <span className="relative z-10 font-mono-num font-bold text-xs text-secondary">
                          {pct}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
