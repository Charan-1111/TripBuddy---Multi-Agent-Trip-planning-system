"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";

export interface VerticalSectionTabItem<T extends string> {
  id: T;
  label: string;
  subtitle?: string;
  badge?: string;
  icon: ReactNode;
}

interface VerticalSectionTabsProps<T extends string> {
  ariaLabel: string;
  activeTab: T;
  tabs: VerticalSectionTabItem<T>[];
  onSelectTab: (tab: T) => void;
  children: ReactNode;
}

export function VerticalSectionTabs<T extends string>({
  ariaLabel,
  activeTab,
  tabs,
  onSelectTab,
  children,
}: VerticalSectionTabsProps<T>) {
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    if (
      e.key !== "ArrowDown" &&
      e.key !== "ArrowRight" &&
      e.key !== "ArrowUp" &&
      e.key !== "ArrowLeft"
    ) {
      return;
    }
    e.preventDefault();
    const delta = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
    const nextIdx = (idx + delta + tabs.length) % tabs.length;
    onSelectTab(tabs[nextIdx].id);
    btnRefs.current[nextIdx]?.focus();
  }

  return (
    <div className="tb-vertical-tab-layout">
      <aside className="card-tactile rounded-2xl tb-vertical-tab-rail">
        <div
          className="tb-vertical-tab-list"
          role="tablist"
          aria-label={ariaLabel}
          aria-orientation="vertical"
        >
          {tabs.map((tab, idx) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  btnRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                id={`vtab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`vpanel-${tab.id}`}
                onClick={() => onSelectTab(tab.id)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={`tb-vertical-tab-btn chip-press ${isActive ? "is-active" : ""}`}
              >
                <span className="tb-vertical-tab-icon" aria-hidden="true">
                  {tab.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold text-primary truncate">
                      {tab.label}
                    </span>
                    {tab.badge && (
                      <span className="text-10 font-mono-num px-1.5 py-0.5 rounded-full bg-teal-soft shrink-0">
                        {tab.badge}
                      </span>
                    )}
                  </span>
                  {tab.subtitle && (
                    <span className="block text-11 text-muted truncate mt-0.5">
                      {tab.subtitle}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      <div
        key={activeTab}
        id={`vpanel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`vtab-${activeTab}`}
        className="tb-vertical-tab-content tb-vpanel-enter"
      >
        {children}
      </div>
    </div>
  );
}
