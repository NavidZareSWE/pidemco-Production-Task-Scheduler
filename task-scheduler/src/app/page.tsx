"use client";

import { useState } from "react";
import { Toaster } from "react-hot-toast";
import { INITIAL_TASKS } from "@/assets/tasks";
import TaskDetails from "@/components/module/TaskDetails";
import TaskTable from "@/components/module/TaskTable";
import TopBar from "@/components/templates/TopBar";
import type { Filters, Task } from "@/types/task";
import {
  calculateTimeline,
  filterTasks,
  reorderTask,
  toTaskMap,
} from "@/utils/schedule";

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
  const [order, setOrder] = useState<number[]>(INITIAL_ORDER);
  const [history, setHistory] = useState<number[][]>([]);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(
    INITIAL_ORDER[0] ?? null,
  );
  const [isDetailsOpen, setIsDetailsOpen] = useState(true);

  const visibleTasks = filterTasks(order, TASK_MAP, filters);
  const timeline = calculateTimeline(order, TASK_MAP);
  const timelineById = new Map(timeline.map((entry) => [entry.taskId, entry]));
  const selectedTask =
    selectedTaskId !== null ? (TASK_MAP[selectedTaskId] ?? null) : null;

  const handleSelectTask = (taskId: number) => {
    setSelectedTaskId(taskId);
    setIsDetailsOpen(true);
  };

  const handleMove = (source: Task, target: Task) => {
    const result = reorderTask(order, source.id, target.id, TASK_MAP);
    if (result.ok && source.id !== target.id) {
      setHistory((prev) => [...prev, order]);
      setOrder(result.order);
    }
    return result;
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    setOrder(history[history.length - 1]);
    setHistory((prev) => prev.slice(0, -1));
  };

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const handleReset = () => {
    setOrder(INITIAL_ORDER);
    setHistory([]);
    setFilters(DEFAULT_FILTERS);
  };

  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-col gap-4 p-4 lg:p-6">
      <Toaster position="bottom-right" />

      <TopBar
        filters={filters}
        workshops={WORKSHOPS}
        canUndo={history.length > 0}
        undoCount={history.length}
        onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
        onClear={resetFilters}
        onUndo={handleUndo}
        onReset={handleReset}
      />

      <div className="flex flex-col xl:flex-row xl:items-start">
        <div className="min-w-0 flex-1 transition-all duration-300 ease-in-out">
          <TaskTable
            data={visibleTasks}
            timeline={timeline}
            selectedTaskId={isDetailsOpen ? selectedTaskId : null}
            onSelectTask={handleSelectTask}
            onRowMove={handleMove}
          />
        </div>

        <div
          aria-hidden={!isDetailsOpen}
          className={`overflow-hidden transition-all duration-300 ease-in-out xl:sticky xl:top-24 xl:shrink-0 ${
            isDetailsOpen
              ? "mt-4 max-h-[1000px] opacity-100 xl:mt-0 xl:ml-4 xl:max-h-none xl:w-[354px]"
              : "pointer-events-none mt-0 max-h-0 opacity-0 xl:ml-0 xl:w-0"
          }`}
        >
          <div
            className={`p-0.5 transition-transform duration-300 ease-in-out xl:w-[354px] ${
              isDetailsOpen ? "translate-x-0" : "xl:translate-x-4"
            }`}
          >
            <TaskDetails
              task={selectedTask}
              tasks={INITIAL_TASKS}
              taskMap={TASK_MAP}
              order={order}
              timelineById={timelineById}
              onSelect={handleSelectTask}
              onClose={() => setIsDetailsOpen(false)}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
