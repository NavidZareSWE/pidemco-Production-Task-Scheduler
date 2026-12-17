import MaskIcon from "@/components/common/MaskIcon";
import type { TaskStatus } from "@/types/task";

const STATUS_STYLES: Record<TaskStatus, string> = {
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-600/25",
  Ready: "bg-blue-50 text-blue-700 ring-blue-600/25",
  Waiting: "bg-amber-50 text-amber-700 ring-amber-600/25",
};

const STATUS_ICONS: Record<TaskStatus, string> = {
  Completed: "/icons/check.svg",
  Ready: "/icons/play.svg",
  Waiting: "/icons/hourglass.svg",
};

type StatusBadgeProps = {
  status: TaskStatus;
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset sm:px-2.5 sm:py-1 ${STATUS_STYLES[status]}`}
    >
      <MaskIcon src={STATUS_ICONS[status]} />
      {status}
    </span>
  );
}
