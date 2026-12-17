import Table, { type TableColumn } from "./Table";
import type { MoveResult, Task, TaskStatus } from "@/types/task";

const statusStyles: Record<TaskStatus, string> = {
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Ready: "bg-blue-50 text-blue-700 ring-blue-600/20",
  Waiting: "bg-amber-50 text-amber-700 ring-amber-600/20",
};

const styles = {
  id: "font-mono text-xs font-semibold text-slate-500",
  name: "font-medium text-slate-800",
  duration: "tabular-nums",
  dependencies: "font-mono text-xs text-slate-600",
  status:
    "inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
};

const columns: TableColumn<Task>[] = [
  // Basic properties
  { id: "id", header: "ID", field: "id", cellClassName: styles.id },
  {
    id: "name",
    header: "Task name",
    field: "name",
    cellClassName: styles.name,
  },
  { id: "workshop", header: "Workshop", field: "workshop" },

  // Formatted properties
  {
    id: "duration",
    header: "Duration",
    field: "durationHours",
    render: ({ durationHours }) => `${durationHours}h`,
    cellClassName: styles.duration,
  },
  {
    id: "status",
    header: "Status",
    field: "status",
    render: ({ status }) => (
      <span className={`${styles.status} ${statusStyles[status]}`}>
        {status}
      </span>
    ),
  },
  {
    id: "dependencies",
    header: "Depends on",
    field: "dependencyIds",
    render: ({ dependencyIds }) =>
      dependencyIds.length ? dependencyIds.join(", ") : "—",
    cellClassName: styles.dependencies,
  },
];

type TaskTableProps = {
  data: readonly Task[];
  onRowMove?: (source: Task, target: Task) => MoveResult;
};

export default function TaskTable({ data, onRowMove }: TaskTableProps) {
  return (
    <Table
      data={data}
      columns={columns}
      getRowID={({ id }) => id}
      onRowMove={onRowMove}
      tableClassName="min-w-[900px] w-full"
      footer={
        <span className="text-xs text-slate-500">
          Total tasks: <strong className="text-slate-700">{data.length}</strong>
        </span>
      }
    />
  );
}
