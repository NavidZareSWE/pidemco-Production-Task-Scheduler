"use client";

import Dropdown from "@/components/common/Dropdown";
import type { Filters, TaskStatus } from "@/types/task";
import { hasActiveFilters } from "@/utils/schedule";

const STATUSES: readonly TaskStatus[] = ["Completed", "Ready", "Waiting"];
const ALL_WORKSHOPS = "All workshops";
const ALL_STATUSES = "All statuses";

const ICONS = {
  filter: "/icons/filter.svg",
  clear: "/icons/clear.svg",
  undo: "/icons/undo.svg",
  reset: "/icons/reset.svg",
} as const;

export interface TopBarProps {
  filters: Filters;
  workshops: readonly string[];
  active?: boolean;
  canUndo: boolean;
  undoCount: number;
  onChange: (patch: Partial<Filters>) => void;
  onClear: () => void;
  onUndo: () => void;
  onReset: () => void;
}

function PublicIcon({
  src,
  size = 14,
  className = "",
}: {
  src: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{
        width: size,
        height: size,
        WebkitMaskImage: `url(${src})`,
        maskImage: `url(${src})`,
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
        WebkitMaskSize: "contain",
        maskSize: "contain",
      }}
    />
  );
}

export default function TopBar({
  filters,
  workshops,
  active,
  canUndo,
  undoCount,
  onChange,
  onClear,
  onUndo,
  onReset,
}: TopBarProps) {
  const isFilterActive = active ?? hasActiveFilters(filters);

  const workshopOptions = [ALL_WORKSHOPS, ...workshops];
  const statusOptions = [ALL_STATUSES, ...STATUSES];

  const selectedWorkshop =
    filters.workshop === "all" ? ALL_WORKSHOPS : filters.workshop;

  const selectedStatus =
    filters.status === "all" ? ALL_STATUSES : filters.status;

  return (
    <div
      role="group"
      aria-label="Schedule filters and actions"
      className="sticky top-4 z-30 flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-white/80 bg-white/75 px-5 py-4 shadow-[0_8px_32px_rgba(15,76,122,0.08)] ring-1 ring-brand-600/10 backdrop-blur-xl backdrop-saturate-150"
    >
      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-brand-700/80">
            <PublicIcon src={ICONS.filter} size={13} />
            Workshop
          </span>

          <Dropdown
            key={filters.workshop}
            title={selectedWorkshop}
            options={workshopOptions}
            onSelect={(option) =>
              onChange({
                workshop: option === ALL_WORKSHOPS ? "all" : option,
              })
            }
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-brand-700/80">
            <PublicIcon src={ICONS.filter} size={13} />
            Status
          </span>

          <Dropdown
            key={filters.status}
            title={selectedStatus}
            options={statusOptions}
            onSelect={(option) =>
              onChange({
                status:
                  option === ALL_STATUSES ? "all" : (option as TaskStatus),
              })
            }
          />
        </div>

        {/* Clear filters */}
        <button
          type="button"
          onClick={onClear}
          disabled={!isFilterActive}
          aria-label="Clear all filters"
          title="Clear all filters"
          className="group inline-flex items-center gap-1.5 rounded-xl border border-transparent px-3 py-2.5 text-sm font-medium text-slate-500 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-brand-500/20 hover:bg-brand-50/80 hover:text-brand-700 hover:shadow-sm active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:border-transparent disabled:hover:bg-transparent disabled:hover:text-slate-500 disabled:hover:shadow-none disabled:active:scale-100"
        >
          <PublicIcon
            src={ICONS.clear}
            size={14}
            className="transition-transform duration-200 ease-out group-hover:rotate-90 group-hover:scale-110"
          />
          Clear filters
        </button>
      </div>

      {/* Schedule actions */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="inline-flex items-center gap-2 rounded-xl border border-white/80 bg-white/70 px-3.5 py-2.5 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-900/5 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-500/30 hover:bg-white hover:text-brand-700 hover:shadow-md active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:border-white/80 disabled:hover:bg-white/70 disabled:hover:text-slate-700 disabled:hover:shadow-sm disabled:active:scale-100"
        >
          <PublicIcon src={ICONS.undo} size={15} />
          <span>Undo</span>

          {undoCount > 0 && (
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand-50/90 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-brand-600 ring-1 ring-inset ring-brand-500/20">
              {undoCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-brand-500 to-brand-600 px-3.5 py-2.5 text-sm font-medium text-white shadow-[0_4px_14px_rgba(15,76,122,0.28)] ring-1 ring-inset ring-white/25 transition-all duration-200 hover:-translate-y-0.5 hover:from-brand-600 hover:to-brand-700 hover:shadow-[0_6px_18px_rgba(15,76,122,0.32)] active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/35 focus-visible:ring-offset-2"
        >
          <PublicIcon src={ICONS.reset} size={15} />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}