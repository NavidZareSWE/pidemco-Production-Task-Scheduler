import type { ReactNode } from "react";
import MaskIcon from "@/components/common/MaskIcon";
import type { Task, TimelineEntry } from "@/types/task";

type DependencyGraphProps = {
  task: Task;
  entry?: TimelineEntry;
  prerequisites: readonly Task[];
  dependents: readonly Task[];
  order: readonly number[];
  timelineById: ReadonlyMap<number, TimelineEntry>;
  onSelect: (id: number) => void;
};

type GraphNodeProps = {
  task: Task;
  position: number;
  entry?: TimelineEntry;
  variant: "prereq" | "dependent";
  onSelect: (id: number) => void;
};

const NODE_ACCENT: Record<GraphNodeProps["variant"], string> = {
  prereq: "border-l-brand-500/75",
  dependent: "border-l-accent-500/80",
};

function GraphNode({
  task,
  position,
  entry,
  variant,
  onSelect,
}: GraphNodeProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(task.id)}
      className={`group flex min-h-11 w-full min-w-0 cursor-pointer flex-col justify-center rounded-lg border border-slate-300/95 border-l-[3px] ${NODE_ACCENT[variant]} bg-white px-2.5 py-2 text-left shadow-xs transition-all hover:-translate-y-px hover:border-brand-500 hover:bg-brand-50/40 hover:shadow-sm active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 xl:px-3`}
    >
      <span className="flex w-full flex-wrap items-center justify-between gap-1">
        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-brand-700 group-hover:bg-brand-100/70">
          #{task.id}
        </span>
        <span className="font-mono text-[11px] font-medium tabular-nums text-slate-500">
          Pos #{position}
        </span>
      </span>

      <span className="mt-1 line-clamp-2 text-xs font-semibold leading-snug text-slate-900 group-hover:text-brand-700">
        {task.name}
      </span>

      {entry && (
        <span className="mt-0.5 font-mono text-[11px] font-medium tabular-nums text-slate-600">
          {entry.startHour}h – {entry.endHour}h
        </span>
      )}
    </button>
  );
}

type GraphTierProps = {
  label: string;
  count: number;
  emptyText: string;
  multi: boolean;
  children: ReactNode;
};

function GraphTier({
  label,
  count,
  emptyText,
  multi,
  children,
}: GraphTierProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
          {label}
        </h3>
        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-700 ring-1 ring-inset ring-slate-300/90">
          {count}
        </span>
      </div>

      {count > 0 ? (
        <div
          className={`grid gap-2 ${
            multi
              ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2"
              : "grid-cols-1"
          }`}
        >
          {children}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white/55 px-3 py-2 text-center text-xs font-medium text-slate-500">
          {emptyText}
        </div>
      )}
    </div>
  );
}

export default function DependencyGraph({
  task,
  entry,
  prerequisites,
  dependents,
  order,
  timelineById,
  onSelect,
}: DependencyGraphProps) {
  return (
    <div className="rounded-xl border border-slate-300/80 bg-slate-200/55 p-3 xl:p-3.5">
      <div className="flex items-center gap-2">
        <MaskIcon
          src="/icons/link.svg"
          className="h-3.5 w-3.5 text-brand-700"
        />
        <h2 className="text-xs font-bold uppercase tracking-wide text-brand-700 xl:text-sm">
          Dependency graph
        </h2>
      </div>

      <div className="mt-3 flex flex-col gap-2">
        <GraphTier
          label="Prerequisites"
          count={prerequisites.length}
          emptyText="No prerequisites"
          multi={prerequisites.length > 1}
        >
          {prerequisites.map((pre) => (
            <GraphNode
              key={pre.id}
              task={pre}
              position={order.indexOf(pre.id) + 1}
              entry={timelineById.get(pre.id)}
              variant="prereq"
              onSelect={onSelect}
            />
          ))}
        </GraphTier>

        <div
          aria-hidden="true"
          className="select-none text-center text-xs font-semibold tracking-widest text-slate-500"
        >
          {prerequisites.length > 1 ? (
            <>
              <span className="sm:hidden md:inline xl:hidden">↓</span>
              <span className="hidden sm:inline md:hidden xl:inline">↘ ↙</span>
            </>
          ) : (
            "↓"
          )}
        </div>

        {/* Current task node — primary focal point with subtle border-colored glow */}
        <div className="rounded-lg border-2 border-brand-500 bg-gradient-to-b from-white to-brand-50/90 px-3 py-2.5 shadow-sm shadow-brand-500/35 ring-2 ring-brand-500/15 xl:px-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-brand-700">
              #{task.id}
            </span>
            <span className="inline-flex items-center rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              Current
            </span>
          </div>

          <p className="mt-1 text-sm font-bold leading-snug text-slate-900">
            {task.name}
          </p>

          {entry && (
            <p className="mt-0.5 font-mono text-xs font-medium tabular-nums text-brand-700/85">
              {entry.startHour}h – {entry.endHour}h · {task.durationHours}h
            </p>
          )}
        </div>

        <div
          aria-hidden="true"
          className="select-none text-center text-xs font-semibold tracking-widest text-slate-500"
        >
          {dependents.length > 1 ? (
            <>
              <span className="sm:hidden md:inline xl:hidden">↓</span>
              <span className="hidden sm:inline md:hidden xl:inline">↙ ↘</span>
            </>
          ) : (
            "↓"
          )}
        </div>

        <GraphTier
          label="Next tasks"
          count={dependents.length}
          emptyText="No next tasks"
          multi={dependents.length > 1}
        >
          {dependents.map((dep) => (
            <GraphNode
              key={dep.id}
              task={dep}
              position={order.indexOf(dep.id) + 1}
              entry={timelineById.get(dep.id)}
              variant="dependent"
              onSelect={onSelect}
            />
          ))}
        </GraphTier>
      </div>
    </div>
  );
}
