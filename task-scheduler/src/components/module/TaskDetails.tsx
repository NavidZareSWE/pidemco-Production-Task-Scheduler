import type { ReactNode } from "react";
import MaskIcon from "@/components/common/MaskIcon";
import type { Task, TimelineEntry } from "@/types/task";
import { getDependents, type TaskMap } from "@/utils/schedule";
import { getWorkshopColor } from "@/utils/workshop";
import DependencyGraph from "./DependencyGraph";
import StatusBadge from "./StatusBadge";

type TaskDetailsProps = {
  task: Task | null;
  tasks: readonly Task[];
  taskMap: TaskMap;
  order: readonly number[];
  timelineById: ReadonlyMap<number, TimelineEntry>;
  onSelect: (id: number) => void;
  onClose?: () => void;
};

function DetailBox({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-slate-200/80 bg-surface-50 px-3 py-2.5">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-800">
        {children}
      </dd>
    </div>
  );
}

export default function TaskDetails({
  task,
  tasks,
  taskMap,
  order,
  timelineById,
  onSelect,
  onClose,
}: TaskDetailsProps) {
  if (!task) {
    return (
      <aside
        aria-label="Task details"
        className="relative flex flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-xs"
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task details"
            title="Close"
            className="absolute top-3.5 right-3.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-brand-500/40 hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          >
            <MaskIcon src="/icons/clear.svg" className="h-3.5 w-3.5" />
          </button>
        )}

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-500/20">
          <MaskIcon src="/icons/info.svg" className="h-5 w-5" />
        </div>
        <h2 className="mt-3 text-sm font-semibold text-slate-900">
          Task details
        </h2>
        <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
          Select any task from the schedule to inspect its timeline window and
          dependency graph.
        </p>
      </aside>
    );
  }

  const entry = timelineById.get(task.id);
  const dependents = getDependents(task.id, tasks);
  const prerequisites = task.dependencyIds
    .map((id) => taskMap[id])
    .filter((t): t is Task => Boolean(t));
  const positionIndex = order.indexOf(task.id);

  return (
    <aside
      aria-label="Task details"
      className="flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs"
    >
      {/* Header */}
      <div className="border-b border-slate-100 pb-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-brand-50 px-2 py-0.5 font-mono text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-500/20">
              #{task.id}
            </span>
            <StatusBadge status={task.status} />
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close task details"
              title="Close task details"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-brand-500/40 hover:bg-brand-50 hover:text-brand-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
            >
              <MaskIcon src="/icons/clear.svg" className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <h2 className="mt-2.5 text-base font-semibold tracking-tight text-slate-900">
          {task.name}
        </h2>
      </div>

      {/* Metadata grid */}
      <dl className="grid grid-cols-2 gap-2.5">
        <DetailBox label="Workshop">
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: getWorkshopColor(task.workshop) }}
          />
          <span className="truncate">{task.workshop}</span>
        </DetailBox>

        <DetailBox label="Duration">
          <MaskIcon
            src="/icons/clock.svg"
            className="h-3.5 w-3.5 text-slate-500"
          />
          <span className="tabular-nums">{task.durationHours}h</span>
        </DetailBox>

        <DetailBox label="Estimated window">
          <span className="font-mono text-xs tabular-nums text-slate-700">
            {entry ? `${entry.startHour}h – ${entry.endHour}h` : "—"}
          </span>
        </DetailBox>

        <DetailBox label="Position">
          <span className="tabular-nums">
            {positionIndex >= 0
              ? `#${positionIndex + 1} of ${order.length}`
              : "—"}
          </span>
        </DetailBox>
      </dl>

      {/* Dependency Graph */}
      <DependencyGraph
        task={task}
        entry={entry}
        prerequisites={prerequisites}
        dependents={dependents}
        order={order}
        timelineById={timelineById}
        onSelect={onSelect}
      />
    </aside>
  );
}
