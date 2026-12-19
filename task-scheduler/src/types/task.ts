export type TaskStatus = "Completed" | "Ready" | "Waiting";

export type TaskViewMode = "table" | "timeline";

export type Language = "en" | "fa" | "both";

export interface Task {
  id: number;
  name: string;
  workshop: string;
  durationHours: number;
  status: TaskStatus;
  /** IDs of direct prerequisite tasks. */
  dependencyIds: number[];
}

export interface Filters {
  workshop: string | "all";
  status: TaskStatus | "all";
}

export interface TimelineEntry {
  taskId: number;
  startHour: number;
  endHour: number;
}

export interface DependencyViolation {
  taskId: number;
  dependencyId: number;
  message: string;
}

export type MoveResult =
  | { ok: true; order: number[] }
  | { ok: false; reason: string; violation?: DependencyViolation };

export type NoticeKind = "error" | "info";

export type NoticePayload =
  | { type: "violation"; taskId: number; dependencyId: number }
  | { type: "taskNotFound" }
  | { type: "undone" }
  | { type: "reset" };

export interface NoticeState {
  seq: number;
  kind: NoticeKind;
  payload: NoticePayload;
}
