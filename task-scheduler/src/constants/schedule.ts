import type { Filters, TaskStatus } from "@/types/task";

export const FILTER_ALL = "all" as const;

export const DEFAULT_FILTERS: Filters = {
  workshop: FILTER_ALL,
  status: FILTER_ALL,
};

export const TASK_STATUSES: readonly TaskStatus[] = [
  "Completed",
  "Ready",
  "Waiting",
];
