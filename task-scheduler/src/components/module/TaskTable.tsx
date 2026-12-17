import MaskIcon from "@/components/common/MaskIcon";
import type { MoveResult, Task, TimelineEntry } from "@/types/task";
import { getWorkshopColor } from "@/utils/workshop";
import StatusBadge from "./StatusBadge";
import Table, { type TableColumn } from "./Table";
import TimelineBar from "./TimelineBar";

type TaskTableProps = {
  data: readonly Task[];
  timeline?: readonly TimelineEntry[];
  selectedTaskId?: number | null;
  onSelectTask?: (taskId: number) => void;
  onRowMove?: (source: Task, target: Task) => MoveResult;
};

export default function TaskTable({
  data,
  timeline,
  selectedTaskId,
  onSelectTask,
  onRowMove,
}: TaskTableProps) {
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

  const totalHours =
    effectiveTimeline[effectiveTimeline.length - 1]?.endHour ?? 0;

  const columns: TableColumn<Task>[] = [
    {
      id: "id",
      header: "ID",
      field: "id",
      render: ({ id }, index) => {
        const position = timelineById.get(id)?.position ?? index + 1;
        return (
          <div className="flex items-center gap-1.5">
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
      render: ({ name, workshop }) => (
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold tracking-[-0.01em] text-slate-900">
            {name}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: getWorkshopColor(workshop) }}
            />
            {workshop}
          </span>
        </div>
      ),
    },
    {
      id: "duration",
      header: "Duration",
      field: "durationHours",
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
            totalHours={totalHours}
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
    <Table
      data={data}
      columns={columns}
      getRowID={({ id }) => id}
      selectedRowId={selectedTaskId}
      onRowSelect={onSelectTask ? (task) => onSelectTask(task.id) : undefined}
      onRowMove={onRowMove}
      tableClassName="w-full"
      footer={
        <div className="flex w-full items-center justify-between text-xs text-slate-600">
          <span>
            Total tasks:{" "}
            <strong className="font-semibold text-slate-800">
              {data.length}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <MaskIcon
              src="/icons/clock.svg"
              className="h-3.5 w-3.5 text-slate-500"
            />
            Total duration:{" "}
            <strong className="font-semibold text-slate-800">
              {totalHours}h
            </strong>
          </span>
        </div>
      }
    />
  );
}
