import type {
  DependencyViolation,
  Filters,
  MoveResult,
  Task,
  TimelineEntry,
} from "@/types/task";

export type TaskMap = Readonly<Partial<Record<number, Task>>>;

const getName = (task: Task): string => `[#${task.id} ${task.name}]`;

export const toTaskMap = (tasks: readonly Task[]): TaskMap => {
  const taskMap: Record<number, Task> = {};

  tasks.forEach((task) => {
    taskMap[task.id] = task;
  });

  return taskMap;
};

export function getDependents(taskId: number, tasks: readonly Task[]): Task[] {
  return tasks.filter((t) => t.dependencyIds.includes(taskId));
}

export function findViolation(
  order: readonly number[],
  tasks: TaskMap,
): DependencyViolation | null {
  const visited = new Set<number>();

  for (const taskId of order) {
    const task = tasks[taskId];

    if (!task) {
      throw new Error(`Task #${taskId} does not exist.`);
    }

    for (const dependencyId of task.dependencyIds) {
      if (!visited.has(dependencyId)) {
        const dependency = tasks[dependencyId];

        return {
          taskId,
          dependencyId,
          message: dependency
            ? `Cannot reorder task — dependency conflict.\n\n${getName(task)} must stay after its prerequisite ${getName(dependency)}.`
            : `Cannot reorder task — dependency conflict.\n\n${getName(task)} has an unknown prerequisite #${dependencyId}.`,
        };
      }
    }

    visited.add(taskId);
  }

  return null;
}

export function isValidOrder(
  order: unknown,
  tasks: TaskMap,
): order is number[] {
  if (!Array.isArray(order) || order.length !== Object.keys(tasks).length)
    return false;

  if (new Set(order).size !== order.length) return false;

  if (
    !order.every(
      (id) =>
        typeof id === "number" &&
        Object.prototype.hasOwnProperty.call(tasks, id),
    )
  )
    return false;

  return findViolation(order, tasks) === null;
}

export function reorderTask(
  taskOrder: readonly number[],
  srcTaskId: number,
  tgtTaskId: number,
  tasks: TaskMap,
): MoveResult {
  const srcIndex = taskOrder.indexOf(srcTaskId);
  const tgtIndex = taskOrder.indexOf(tgtTaskId);

  if (srcIndex === -1 || tgtIndex === -1)
    return { ok: false, reason: "Task not found in the schedule." };

  if (srcIndex === tgtIndex) return { ok: true, order: [...taskOrder] };

  const updatedOrder = [...taskOrder];

  updatedOrder.splice(srcIndex, 1);
  updatedOrder.splice(tgtIndex, 0, srcTaskId);

  const violation = findViolation(updatedOrder, tasks);

  if (violation) {
    return {
      ok: false,
      reason: violation.message,
      violation,
    };
  }

  return { ok: true, order: updatedOrder };
}

export function moveTaskByStep(
  order: readonly number[],
  taskId: number,
  delta: -1 | 1,
  tasks: TaskMap,
): MoveResult {
  const index = order.indexOf(taskId);
  if (index === -1)
    return { ok: false, reason: "Task not found in the schedule." };

  const tgtIndex = index + delta;
  if (tgtIndex < 0 || tgtIndex >= order.length)
    return { ok: true, order: [...order] };

  return reorderTask(order, taskId, order[tgtIndex], tasks);
}

export function calculateTimeline(
  order: readonly number[],
  tasks: TaskMap,
): TimelineEntry[] {
  let currHour = 0;

  return order.map((taskId) => {
    const durationHours = tasks[taskId]?.durationHours || 0;

    const timelineEntry: TimelineEntry = {
      taskId,
      startHour: currHour,
      endHour: currHour + durationHours,
    };

    currHour += durationHours;

    return timelineEntry;
  });
}

export const hasActiveFilters = (filters: Filters): boolean =>
  filters.workshop !== "all" || filters.status !== "all";

export function filterOrder(
  order: readonly number[],
  tasks: TaskMap,
  filters: Filters,
): number[] {
  return order.filter((taskId) => {
    const task = tasks[taskId];

    return (
      task !== undefined &&
      (filters.workshop === "all" || task.workshop === filters.workshop) &&
      (filters.status === "all" || task.status === filters.status)
    );
  });
}

export function filterTasks(
  order: readonly number[],
  tasks: TaskMap,
  filters: Filters,
): Task[] {
  return filterOrder(order, tasks, filters).map(
    (taskId) => tasks[taskId] as Task,
  );
}
