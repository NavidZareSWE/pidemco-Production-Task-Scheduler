"use client";

import { useState } from "react";
import { INITIAL_TASKS } from "@/assets/tasks";
import TaskTable from "@/components/module/TaskTable";
import TopBar from "@/components/templates/TopBar";
import type { Filters, Task } from "@/types/task";
import { filterOrder, toTaskMap } from "@/utils/schedule";

const DEFAULT_FILTERS: Filters = {
  workshop: "all",
  status: "all",
};

const INITIAL_ORDER = INITIAL_TASKS.map((task) => task.id);
const TASK_MAP = toTaskMap(INITIAL_TASKS);
const WORKSHOPS = Array.from(
  new Set(INITIAL_TASKS.map((task) => task.workshop)),
);

export default function Page() {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);

  const visibleTasks = filterOrder(INITIAL_ORDER, TASK_MAP, filters)
    .map((id) => TASK_MAP[id])
    .filter((task): task is Task => task !== undefined);

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-6">
      <TopBar
        filters={filters}
        workshops={WORKSHOPS}
        canUndo={false}
        undoCount={0}
        onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
        onClear={resetFilters}
        onUndo={() => {}}
        onReset={resetFilters}
      />

      <TaskTable data={visibleTasks} />
    </main>
  );
}