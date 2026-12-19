"use client";

import { useState } from "react";
import MaskIcon from "@/components/common/MaskIcon";
import type {
  MoveResult,
  Task,
  TaskViewMode,
  TimelineEntry,
} from "@/types/task";
import { toTaskMap } from "@/utils/schedule";
import { getWorkshopColor } from "@/utils/workshop";
import StatusBadge from "./StatusBadge";
import Table, { type TableColumn } from "./Table";
import TaskTimeline from "./TaskTimeline";
import TimelineBar from "./TimelineBar";

type TaskTableProps = {
  data: readonly Task[];
  allTasks?: readonly Task[];
  filtersActive?: boolean;
  timeline?: readonly TimelineEntry[];
  view?: TaskViewMode;
  onViewChange?: (view: TaskViewMode) => void;
  selectedTaskId?: number | null;
  onSelectTask?: (taskId: number) => void;
  onRowMove?: (source: Task, target: Task) => MoveResult;
};

export default function TaskTable({
  data,
  allTasks,
  filtersActive = false,
  timeline,
  view,
  onViewChange,
  selectedTaskId,
  onSelectTask,
  onRowMove,
}: TaskTableProps) {
  const [internalView, setInternalView] = useState<TaskViewMode>("table");
  const activeView = view ?? internalView;

  const handleViewChange = (nextView: TaskViewMode) => {
    if (view === undefined) {
      setInternalView(nextView);
    }
    onViewChange?.(nextView);
  };

  const effectiveTimeline: readonly TimelineEntry[] =
    timeline ??
    data.reduce<TimelineEntry[]>((acc, task) => {
      const startHour = acc[acc.length - 1]?.endHour ?? 0;
      acc.push({
        taskId: task.id,
        startHour,
        endHour: startHour + task.durationHours,
      });
      return acc;
    }, []);

  const timelineById = new Map<
    number,
    { entry: TimelineEntry; position: number }
  >(
    effectiveTimeline.map((entry, idx) => [
      entry.taskId,
      { entry, position: idx + 1 },
    ]),
  );

  const scheduleTasks = allTasks ?? data;
  const taskMap = toTaskMap(scheduleTasks);
  const scheduleOrder = effectiveTimeline.map((entry) => entry.taskId);
  const visibleSet = new Set(data.map((task) => task.id));

  const scheduleTotalHours =
    effectiveTimeline[effectiveTimeline.length - 1]?.endHour ?? 0;
  const visibleTotalHours = data.reduce(
    (sum, task) => sum + task.durationHours,
    0,
  );

  const columns: TableColumn<Task>[] = [
    {
      id: "id",
      header: "ID",
      field: "id",
      render: ({ id }, index) => {
        const position = timelineById.get(id)?.position ?? index + 1;
        return (
          <div className="flex flex-col items-start gap-0.5 lg:flex-row lg:items-center lg:gap-1.5">
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-slate-100 px-1.5 font-mono text-xs font-semibold tabular-nums text-slate-800 ring-1 ring-inset ring-slate-300/80">
              {position}
            </span>
            <span className="font-mono text-xs font-semibold text-brand-700">
              #{id}
            </span>
          </div>
        );
      },
    },
    {
      id: "name",
      header: "Task & Workshop",
      field: "name",
      cellClassName: "whitespace-normal lg:whitespace-nowrap",
      render: ({ name, workshop, durationHours }) => (
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold leading-snug tracking-[-0.01em] text-slate-900">
            {name}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: getWorkshopColor(workshop) }}
            />
            <span>{workshop}</span>
            <span className="font-mono text-[11px] tabular-nums text-slate-500 lg:hidden">
              · {durationHours}h
            </span>
          </span>
        </div>
      ),
    },
    {
      id: "duration",
      header: "Duration",
      field: "durationHours",
      headerClassName: "hidden lg:table-cell",
      cellClassName: "hidden lg:table-cell",
      render: ({ durationHours }) => (
        <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums text-slate-900">
          <MaskIcon
            src="/icons/clock.svg"
            className="h-3.5 w-3.5 text-slate-500"
          />
          {durationHours}h
        </span>
      ),
    },
    {
      id: "timeline",
      header: "Estimated Time",
      render: ({ id, durationHours, workshop }) => {
        const entry = timelineById.get(id)?.entry;
        return (
          <TimelineBar
            startHour={entry?.startHour ?? 0}
            endHour={entry?.endHour ?? durationHours}
            totalHours={scheduleTotalHours}
            color={getWorkshopColor(workshop)}
          />
        );
      },
    },
    {
      id: "status",
      header: "Status",
      field: "status",
      render: ({ status }) => <StatusBadge status={status} />,
    },
    {
      id: "dependencies",
      header: "Dependencies",
      field: "dependencyIds",
      headerClassName: "hidden xl:table-cell",
      cellClassName: "hidden xl:table-cell",
      render: ({ dependencyIds }) => (
        <span className="inline-flex items-center gap-1.5 text-xs">
          <MaskIcon
            src="/icons/link.svg"
            className="h-3.5 w-3.5 text-slate-500"
          />
          {dependencyIds.length > 0 ? (
            <span className="font-mono font-medium text-slate-800">
              After {dependencyIds.map((depId) => `#${depId}`).join(", ")}
            </span>
          ) : (
            <span className="font-medium text-slate-500">Independent</span>
          )}
        </span>
      ),
    },
  ];

  return (
    <div className="w-full rounded-xl border border-slate-200/80 bg-white shadow-xs">
      {activeView === "table" ? (
        <Table
          embedded
          data={data}
          columns={columns}
          getRowID={({ id }) => id}
          selectedRowId={selectedTaskId}
          onRowSelect={
            onSelectTask ? (task) => onSelectTask(task.id) : undefined
          }
          onRowMove={onRowMove}
          tableClassName="w-full"
          renderMobileCard={(task, index) => {
            const timelineMeta = timelineById.get(task.id);
            const position = timelineMeta?.position ?? index + 1;
            const entry = timelineMeta?.entry;
            const workshopColor = getWorkshopColor(task.workshop);

            return (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="inline-flex h-5.5 min-w-5.5 shrink-0 items-center justify-center rounded-md bg-slate-100 px-1.5 font-mono text-xs font-semibold tabular-nums text-slate-800 ring-1 ring-inset ring-slate-300/80">
                      {position}
                    </span>
                    <span className="font-mono text-xs font-semibold text-brand-700">
                      #{task.id}
                    </span>
                  </div>
                  <StatusBadge status={task.status} />
                </div>

                <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
                  <h3 className="text-sm font-semibold leading-snug tracking-[-0.01em] text-slate-900">
                    {task.name}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: workshopColor }}
                      />
                      {task.workshop}
                    </span>

                    <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-slate-800">
                      <MaskIcon
                        src="/icons/clock.svg"
                        className="h-3 w-3 text-slate-500"
                      />
                      {task.durationHours}h
                    </span>

                    <span className="inline-flex items-center gap-1 text-[11px]">
                      <MaskIcon
                        src="/icons/link.svg"
                        className="h-3 w-3 text-slate-500"
                      />
                      {task.dependencyIds.length > 0 ? (
                        <span className="font-mono font-medium text-slate-700">
                          {task.dependencyIds
                            .map((depId) => `#${depId}`)
                            .join(", ")}
                        </span>
                      ) : (
                        <span className="text-slate-500">Independent</span>
                      )}
                    </span>
                  </div>
                </div>

                <div className="pt-0.5">
                  <TimelineBar
                    startHour={entry?.startHour ?? 0}
                    endHour={entry?.endHour ?? task.durationHours}
                    totalHours={scheduleTotalHours}
                    color={workshopColor}
                  />
                </div>
              </div>
            );
          }}
        />
      ) : (
        <TaskTimeline
          order={scheduleOrder}
          tasks={scheduleTasks}
          taskMap={taskMap}
          timelineById={timelineById}
          totalHours={scheduleTotalHours}
          selectedTaskId={selectedTaskId}
          visibleSet={visibleSet}
          filtersActive={filtersActive}
          onSelectTask={onSelectTask}
          onRowMove={onRowMove}
        />
      )}

      {/* Persistent task container footer */}
      <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-b-[11px] border-t border-slate-200 bg-slate-50/70 px-3.5 py-2.5 sm:flex-nowrap sm:px-4 sm:py-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
          <span className="whitespace-nowrap">
            Total tasks:{" "}
            <strong className="font-semibold tabular-nums text-slate-800">
              {data.length}
            </strong>
          </span>
          <span aria-hidden="true" className="select-none text-slate-300">
            |
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums">
            <MaskIcon
              src="/icons/clock.svg"
              className="h-3.5 w-3.5 text-slate-500"
            />
            Total duration:{" "}
            <strong className="font-semibold text-slate-800">
              {visibleTotalHours}h
            </strong>
          </span>
        </div>

        <div
          role="group"
          aria-label="Task view mode"
          className="flex shrink-0 items-center rounded-lg border border-slate-200/90 bg-white p-0.5 shadow-xs"
        >
          <button
            type="button"
            aria-pressed={activeView === "table"}
            onClick={() => handleViewChange("table")}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/35 ${
              activeView === "table"
                ? "bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-xs"
                : "text-slate-600 hover:bg-brand-50/70 hover:text-brand-700"
            }`}
          >
            <MaskIcon src="/icons/table.svg" className="h-3.5 w-3.5" />
            <span>Table</span>
          </button>

          <button
            type="button"
            aria-pressed={activeView === "timeline"}
            onClick={() => handleViewChange("timeline")}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/35 ${
              activeView === "timeline"
                ? "bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-xs"
                : "text-slate-600 hover:bg-brand-50/70 hover:text-brand-700"
            }`}
          >
            <MaskIcon src="/icons/timeline.svg" className="h-3.5 w-3.5" />
            <span>Timeline</span>
          </button>
        </div>
      </div>
    </div>
  );
}
