"use client";

import React from "react";
import type { Trip } from "./types";

interface BriefTabProps {
  trip: Trip;
  onCopyMarkdown: (markdown: string) => void;
}

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex =
    /(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    if (match[2] && match[3]) {
      nodes.push(
        <a
          key={`lnk-${key++}`}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
        >
          {match[2]} ↗
        </a>,
      );
    } else if (match[4]) {
      nodes.push(<strong key={`b-${key++}`}>{match[4]}</strong>);
    } else if (match[5]) {
      nodes.push(<em key={`i-${key++}`}>{match[5]}</em>);
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function SafeMarkdownBrief({ markdown }: { markdown: string }) {
  if (!markdown.trim()) {
    return (
      <p className="text-muted">
        No full AI brief available for this trip yet. Generate a trip via
        TripBuddy AI or load the sample 7-Day Delhi response to view the
        complete multi-agent dossier.
      </p>
    );
  }

  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const raw = lines[i].trim();
    if (!raw) {
      i++;
      continue;
    }

    if (/^---+$/.test(raw)) {
      blocks.push(<hr key={`hr-${key++}`} />);
      i++;
      continue;
    }

    if (raw.startsWith("|") && raw.endsWith("|")) {
      const tableRows: string[][] = [];
      let headerRow: string[] | null = null;

      while (i < lines.length) {
        const rowRaw = lines[i].trim();
        if (!rowRaw.startsWith("|") || !rowRaw.endsWith("|")) break;
        const cells = rowRaw
          .slice(1, -1)
          .split("|")
          .map((c) => c.trim());
        const isSeparator = cells.every((c) => /^:?-{2,}:?$/.test(c));
        if (!isSeparator) {
          if (!headerRow) headerRow = cells;
          else tableRows.push(cells);
        }
        i++;
      }

      if (headerRow) {
        blocks.push(
          <div key={`tbl-${key++}`} className="tb-brief-table-wrap">
            <table>
              <thead>
                <tr>
                  {headerRow.map((c, ci) => (
                    <th key={`th-${ci}`}>{renderInline(c)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row, ri) => (
                  <tr key={`tr-${ri}`}>
                    {row.map((cell, ci) => (
                      <td key={`td-${ci}`}>{renderInline(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
      }
      continue;
    }

    if (raw.startsWith("### ")) {
      blocks.push(<h3 key={`h3-${key++}`}>{renderInline(raw.slice(4))}</h3>);
      i++;
      continue;
    }
    if (raw.startsWith("## ")) {
      blocks.push(<h2 key={`h2-${key++}`}>{renderInline(raw.slice(3))}</h2>);
      i++;
      continue;
    }
    if (raw.startsWith("# ")) {
      blocks.push(<h1 key={`h1-${key++}`}>{renderInline(raw.slice(2))}</h1>);
      i++;
      continue;
    }
    if (raw.startsWith("> ")) {
      blocks.push(
        <blockquote key={`bq-${key++}`}>
          {renderInline(raw.slice(2))}
        </blockquote>,
      );
      i++;
      continue;
    }

    if (/^[-*]\s+/.test(raw)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={`ul-${key++}`}>
          {items.map((it, idx) => (
            <li key={`li-${idx}`}>{renderInline(it)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s+/.test(raw)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={`ol-${key++}`}>
          {items.map((it, idx) => (
            <li key={`oli-${idx}`}>{renderInline(it)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    blocks.push(<p key={`p-${key++}`}>{renderInline(raw)}</p>);
    i++;
  }

  return <>{blocks}</>;
}

export function BriefTab({ trip, onCopyMarkdown }: BriefTabProps) {
  const markdown = trip.rawAnswer ?? "";

  return (
    <div className="card-tactile rounded-3xl p-5 sm:p-8 space-y-5">
      <div className="tb-brief-header">
        <div>
          <span className="tb-eyebrow text-teal">
            Multi-Agent Travel Dossier
          </span>
          <h2 className="font-serif-display text-2xl font-bold text-primary m-0 mt-1">
            {trip.title} — Full AI Brief
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {markdown && (
            <button
              type="button"
              onClick={() => onCopyMarkdown(markdown)}
              className="px-3.5 py-2 rounded-xl bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary transition"
            >
              Copy Markdown
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary px-4 py-2 rounded-xl text-xs"
          >
            Print / Export Brief
          </button>
        </div>
      </div>

      <div className="md-brief">
        <SafeMarkdownBrief markdown={markdown} />
      </div>
    </div>
  );
}
