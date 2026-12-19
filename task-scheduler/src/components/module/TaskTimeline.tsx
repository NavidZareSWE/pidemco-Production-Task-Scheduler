"use client";

import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import MaskIcon from "@/components/common/MaskIcon";
import { ICONS } from "@/constants/icons";
import { usePointerReorder } from "@/hooks/usePointerReorder";
import type { MoveResult, Task, TimelineEntry } from "@/types/task";
import { getDependents, type TaskMap } from "@/utils/schedule";

type TimelineMeta = {
  entry: TimelineEntry;
  position: number;
};

type TaskTimelineProps = {
  order: readonly number[];
  tasks: readonly Task[];
  taskMap: TaskMap;
  timelineById: ReadonlyMap<number, TimelineMeta>;
  totalHours: number;
  selectedTaskId?: number | null;
  visibleSet: ReadonlySet<number>;
  filtersActive: boolean;
  onSelectTask?: (id: number) => void;
  onRowMove?: (source: Task, target: Task) => MoveResult;
};

type TooltipState = {
  task: Task;
  entry: TimelineEntry;
  position: number;
  barColor: string;
  left: number;
  top: number;
};

const TOOLTIP_WIDTH = 248;
const TOOLTIP_HEIGHT = 76;
const TOOLTIP_OFFSET = 10;

function getBarColor(task: Task, allTasks: readonly Task[]): string {
  const isIndependent =
    task.dependencyIds.length === 0 &&
    getDependents(task.id, allTasks).length === 0;
  if (isIndependent) return "var(--g-violet)";
  if (task.status === "Completed") return "var(--g-green)";
  if (task.status === "Ready") return "var(--g-blue)";
  return "var(--g-amber)";
}

export default function TaskTimeline({
  order,
  tasks,
  taskMap,
  timelineById,
  totalHours,
  selectedTaskId,
  visibleSet,
  filtersActive,
  onSelectTask,
  onRowMove,
}: TaskTimelineProps) {
  const rowsRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const orderedTasks = order
    .map((id) => taskMap[id])
    .filter((task): task is Task => Boolean(task));

  const canReorder = onRowMove !== undefined && !filtersActive;

  const {
    dragStartIndex,
    dragEndIndex,
    isDraggingAny,
    moveItem,
    startPointerDrag,
    shouldSuppressClick,
    handleItemContextMenu,
    handleGripContextMenu,
  } = usePointerReorder<Task, "timeline">({
    items: orderedTasks,
    containerRef: rowsRef,
    floatingMode: "timeline",
    getIndexAttr: () => "data-timeline-row-index",
    onMove: canReorder ? onRowMove : undefined,
    onSelect: onSelectTask ? (task) => onSelectTask(task.id) : undefined,
    onDragStateChange: (dragging) => {
      if (dragging) setTooltip(null);
    },
  });

  const step = Math.max(1, Math.round(totalHours / 12));
  const ticks: number[] = [];
  for (let h = 0; h < totalHours; h += step) ticks.push(h);
  if (ticks.at(-1) !== totalHours) ticks.push(totalHours);

  const updateTooltip = (
    event: ReactMouseEvent<HTMLElement>,
    task: Task,
    entry: TimelineEntry,
    position: number,
    barColor: string,
  ) => {
    if (isDraggingAny) {
      setTooltip(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;

    const centeredLeft = rect.left + rect.width / 2 - TOOLTIP_WIDTH / 2;
    const left = Math.max(
      12,
      Math.min(centeredLeft, viewportW - TOOLTIP_WIDTH - 12),
    );

    const aboveTop = rect.top - TOOLTIP_HEIGHT - TOOLTIP_OFFSET;
    const top =
      aboveTop < 12
        ? Math.min(
            rect.bottom + TOOLTIP_OFFSET,
            viewportH - TOOLTIP_HEIGHT - 12,
          )
        : aboveTop;

    setTooltip({ task, entry, position, barColor, left, top });
  };

  const handleRowClick = (task: Task) => {
    if (shouldSuppressClick()) return;
    onSelectTask?.(task.id);
  };

  const handleRowKeyDown = (
    event: ReactKeyboardEvent<HTMLDivElement>,
    task: Task,
    index: number,
  ) => {
    if (
      event.target === event.currentTarget &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      onSelectTask?.(task.id);
      return;
    }

    if (!canReorder) return;
    if (event.altKey && event.key === "ArrowUp" && index > 0) {
      event.preventDefault();
      moveItem(index, index - 1);
    } else if (
      event.altKey &&
      event.key === "ArrowDown" &&
      index < orderedTasks.length - 1
    ) {
      event.preventDefault();
      moveItem(index, index + 1);
    }
  };

  return (
    <section className="timeline-section" aria-labelledby="timeline-heading">
      <div className="timeline-card">
        <div className="timeline-head">
          <div className="timeline-head-main">
            <div className="timeline-title-row">
              <MaskIcon
                src={ICONS.clock}
                className="graph-accent-icon h-[17px] w-[17px]"
              />
              <h2 id="timeline-heading">Estimated Production Timeline</h2>
            </div>
            <p className="timeline-sub">
              Sequential execution from hour 0 with no parallel overlap. Drag or
              use order controls to reorder; click any row to inspect.
            </p>
          </div>

          <div className="timeline-head-meta">
            {filtersActive && (
              <span className="timeline-filter-pill">
                Full schedule shown · filtered tasks highlighted
              </span>
            )}
          </div>
        </div>

        <div className="time-axis-wrap" aria-hidden="true">
          <span className="time-axis-order">Order</span>
          <span className="time-axis-task">Task</span>
          <div className="time-axis">
            {ticks.map((tick, idx) => (
              <span key={tick}>
                {idx === ticks.length - 1 ? `${tick}h` : tick}
              </span>
            ))}
          </div>
        </div>

        <div ref={rowsRef} className="timeline-rows">
          {orderedTasks.map((task, index) => {
            const entry = timelineById.get(task.id)?.entry;
            if (!entry) return null;

            const startPct = totalHours
              ? (entry.startHour / totalHours) * 100
              : 0;
            const widthPct = totalHours
              ? (task.durationHours / totalHours) * 100
              : 0;
            const barColor = getBarColor(task, tasks);
            const isSelected = selectedTaskId === task.id;
            const isDimmed = filtersActive && !visibleSet.has(task.id);
            const narrowBar = widthPct < 6;

            const isDragging = dragStartIndex === index;
            const dropPosition =
              dragStartIndex !== null &&
              dragEndIndex === index &&
              dragStartIndex !== index
                ? dragStartIndex < index
                  ? "after"
                  : "before"
                : null;

            const barStyle = {
              "--start": `${startPct}%`,
              "--width": `${widthPct}%`,
              "--bar": barColor,
            } as CSSProperties;

            return (
              <div
                key={task.id}
                data-timeline-row-index={index}
                role="button"
                tabIndex={onSelectTask ? 0 : undefined}
                aria-pressed={onSelectTask ? isSelected : undefined}
                onPointerDown={(e) => startPointerDrag(e, index, "timeline")}
                onContextMenu={handleItemContextMenu}
                onClick={onSelectTask ? () => handleRowClick(task) : undefined}
                onKeyDown={(e) => handleRowKeyDown(e, task, index)}
                className={`time-row${onSelectTask ? " time-row-interactive" : ""}${
                  isSelected ? " time-row-selected" : ""
                }${isDimmed ? " time-row-dimmed" : ""}${
                  isDragging ? " time-row-dragging" : ""
                }${
                  dropPosition === "before"
                    ? " time-row-drop-before"
                    : dropPosition === "after"
                      ? " time-row-drop-after"
                      : ""
                }`}
              >
                <div
                  className="time-controls"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={!canReorder}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      startPointerDrag(e, index, "timeline", true);
                    }}
                    onContextMenu={handleGripContextMenu}
                    aria-label={`Drag to reorder #${task.id} ${task.name}`}
                    title={
                      canReorder
                        ? "Drag to reorder"
                        : "Clear filters to reorder"
                    }
                    className={`time-grip${isDragging ? " time-grip-dragging" : ""}`}
                  >
                    <MaskIcon src={ICONS.grip} className="h-4 w-4" />
                  </button>

                  <div className="time-steps">
                    <button
                      type="button"
                      disabled={!canReorder || index === 0}
                      onClick={() => moveItem(index, index - 1)}
                      aria-label={`Move #${task.id} ${task.name} up`}
                      title="Move up"
                      className="time-step-btn"
                    >
                      <MaskIcon src={ICONS.chevronUp} className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={
                        !canReorder || index === orderedTasks.length - 1
                      }
                      onClick={() => moveItem(index, index + 1)}
                      aria-label={`Move #${task.id} ${task.name} down`}
                      title="Move down"
                      className="time-step-btn"
                    >
                      <MaskIcon src={ICONS.chevronDown} className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <span className="time-name">
                  <span className="time-id">{task.id}</span>
                  <span className="time-sep">·</span>
                  <span className="time-title">{task.name}</span>
                </span>

                <span className="track">
                  <span
                    style={barStyle}
                    onMouseEnter={(e) =>
                      updateTooltip(e, task, entry, index + 1, barColor)
                    }
                    onMouseMove={(e) =>
                      updateTooltip(e, task, entry, index + 1, barColor)
                    }
                    onMouseLeave={() => setTooltip(null)}
                    className="bar"
                  >
                    <span
                      className={`bar-label${narrowBar ? " bar-label-narrow" : ""}`}
                    >
                      {entry.startHour}–{entry.endHour}
                    </span>
                  </span>
                </span>

                {isDragging && (
                  <span aria-hidden="true" className="time-moving-pill">
                    <MaskIcon src={ICONS.move} className="h-3 w-3" />
                    Moving
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="timeline-legend">
          <span>
            <i
              aria-hidden="true"
              className="legend-dot"
              style={{ "--dot": "var(--g-green)" } as CSSProperties}
            />
            Completed
          </span>
          <span>
            <i
              aria-hidden="true"
              className="legend-dot"
              style={{ "--dot": "var(--g-blue)" } as CSSProperties}
            />
            Ready
          </span>
          <span>
            <i
              aria-hidden="true"
              className="legend-dot"
              style={{ "--dot": "var(--g-amber)" } as CSSProperties}
            />
            Waiting
          </span>
          <span>
            <i
              aria-hidden="true"
              className="legend-dot"
              style={{ "--dot": "var(--g-violet)" } as CSSProperties}
            />
            Independent task
          </span>
        </div>
      </div>

      {tooltip && !isDraggingAny && (
        <div
          role="tooltip"
          style={{ left: tooltip.left, top: tooltip.top }}
          className="time-bar-tooltip"
        >
          <div className="time-bar-tooltip-head">
            <span className="time-bar-tooltip-dot-wrap">
              <i
                aria-hidden="true"
                className="time-bar-tooltip-dot"
                style={{ "--dot": tooltip.barColor } as CSSProperties}
              />
              {tooltip.task.status}
            </span>
            <span>Order #{tooltip.position}</span>
          </div>
          <div className="time-bar-tooltip-title">
            {tooltip.task.id} · {tooltip.task.name}
          </div>
          <div className="time-bar-tooltip-meta">
            {tooltip.entry.startHour}–{tooltip.entry.endHour}h ·{" "}
            {tooltip.task.durationHours}h duration
          </div>
        </div>
      )}
    </section>
  );
}
