"use client";

import React from "react";

export function renderInlineMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex =
    /(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;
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
    } else if (match[6]) {
      nodes.push(
        <code key={`c-${key++}`} className="tb-md-code font-mono-num">
          {match[6]}
        </code>,
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function SafeMarkdown({
  markdown,
  emptyFallback,
}: {
  markdown: string;
  emptyFallback?: React.ReactNode;
}) {
  if (!markdown.trim()) {
    return emptyFallback ? <>{emptyFallback}</> : null;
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
                    <th key={`th-${ci}`}>{renderInlineMarkdown(c)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row, ri) => (
                  <tr key={`tr-${ri}`}>
                    {row.map((cell, ci) => (
                      <td key={`td-${ci}`}>{renderInlineMarkdown(cell)}</td>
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
      blocks.push(
        <h3 key={`h3-${key++}`}>{renderInlineMarkdown(raw.slice(4))}</h3>,
      );
      i++;
      continue;
    }
    if (raw.startsWith("## ")) {
      blocks.push(
        <h2 key={`h2-${key++}`}>{renderInlineMarkdown(raw.slice(3))}</h2>,
      );
      i++;
      continue;
    }
    if (raw.startsWith("# ")) {
      blocks.push(
        <h1 key={`h1-${key++}`}>{renderInlineMarkdown(raw.slice(2))}</h1>,
      );
      i++;
      continue;
    }
    if (raw.startsWith("> ")) {
      blocks.push(
        <blockquote key={`bq-${key++}`}>
          {renderInlineMarkdown(raw.slice(2))}
        </blockquote>,
      );
      i++;
      continue;
    }

    if (/^[-*•]\s+/.test(raw)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={`ul-${key++}`}>
          {items.map((it, idx) => (
            <li key={`li-${idx}`}>{renderInlineMarkdown(it)}</li>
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
            <li key={`oli-${idx}`}>{renderInlineMarkdown(it)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    const standaloneBoldMatch = raw.match(/^\*\*([^*]+)\*\*:?$/);
    if (standaloneBoldMatch) {
      blocks.push(
        <h4 key={`h4-${key++}`} className="tb-md-subheading">
          {standaloneBoldMatch[1]}
        </h4>,
      );
      i++;
      continue;
    }

    blocks.push(<p key={`p-${key++}`}>{renderInlineMarkdown(raw)}</p>);
    i++;
  }

  return <>{blocks}</>;
}
