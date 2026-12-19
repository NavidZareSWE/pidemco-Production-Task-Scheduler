"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { INITIAL_TASKS } from "@/assets/tasks";
import MaskIcon from "@/components/common/MaskIcon";
import Toaster from "@/components/common/Toaster";
import TaskDetails from "@/components/module/TaskDetails";
import TaskTable from "@/components/module/TaskTable";
import TopBar from "@/components/templates/TopBar";
import type { Filters, Task, TaskViewMode } from "@/types/task";
import {
  calculateTimeline,
  filterTasks,
  hasActiveFilters,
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
  const [view, setView] = useState<TaskViewMode>("table");
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(
    INITIAL_ORDER[0] ?? null,
  );
  const [isDetailsOpen, setIsDetailsOpen] = useState(true);

  const isFiltered = hasActiveFilters(filters);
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
    if (isFiltered) {
      return {
        ok: false as const,
        reason:
          "Reordering disabled while filters are active.\n\nClear active filters to drag or move tasks with the keyboard.",
      };
    }

    const result = reorderTask(order, source.id, target.id, TASK_MAP);
    if (result.ok && source.id !== target.id) {
      setHistory((prev) => [...prev, order]);
      setOrder(result.order);
      toast.success(`Moved #${source.id} ${source.name}.`);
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
    const isDefaultOrder =
      order.length === INITIAL_ORDER.length &&
      order.every((id, index) => id === INITIAL_ORDER[index]);
    if (isDefaultOrder && history.length === 0 && !isFiltered) return;

    setOrder(INITIAL_ORDER);
    setHistory([]);
    setFilters(DEFAULT_FILTERS);
    toast.success("Schedule reset to initial order.");
  };

  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-col gap-3 p-3 sm:gap-4 sm:p-4 lg:p-6">
      <Toaster />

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

      {isFiltered && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-300/90 border-l-4 border-l-amber-600 bg-amber-50/95 px-3.5 py-2.5 text-amber-900 shadow-xs sm:gap-3 sm:px-4 sm:py-3"
        >
          <MaskIcon
            src="/icons/alert.svg"
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
          />
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-xs font-semibold text-amber-900 sm:text-sm">
              Reordering disabled while filters are active
            </p>
            <p className="text-xs leading-relaxed text-amber-800/95">
              Hidden tasks make the drop position ambiguous. Clear active
              filters to drag or move tasks with the keyboard.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-start">
        <div className="min-w-0 flex-1 transition-all duration-300 ease-in-out">
          <TaskTable
            data={visibleTasks}
            allTasks={INITIAL_TASKS}
            filtersActive={isFiltered}
            timeline={timeline}
            view={view}
            onViewChange={setView}
            selectedTaskId={isDetailsOpen ? selectedTaskId : null}
            onSelectTask={handleSelectTask}
            onRowMove={isFiltered ? undefined : handleMove}
          />
        </div>

        <div
          aria-hidden={!isDetailsOpen}
          inert={!isDetailsOpen}
          className={`overflow-hidden transition-all duration-300 ease-in-out md:sticky md:top-4 md:shrink-0 lg:top-28 ${
            isDetailsOpen
              ? "mt-3 max-h-[2000px] opacity-100 sm:mt-4 md:mt-0 md:ml-3 md:max-h-none md:w-[252px] lg:ml-4 lg:w-[300px] xl:w-[348px]"
              : "pointer-events-none mt-0 max-h-0 opacity-0 md:ml-0 md:w-0"
          }`}
        >
          <div
            className={`p-0.5 transition-transform duration-300 ease-in-out md:w-[252px] lg:w-[300px] xl:w-[348px] ${
              isDetailsOpen ? "translate-x-0" : "md:translate-x-4"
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
