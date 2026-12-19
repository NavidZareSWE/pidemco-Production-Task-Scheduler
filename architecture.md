# Architecture

This document explains how `pidemco-Production-Task-Scheduler` is structured and how its core features work based on the current implementation in `task-scheduler/`.

## 1. State Management & Schedule Order Storage

The application uses React's built-in `useState` hooks without an external state management library. All core schedule state is centralized in `src/app/page.tsx`.

### Static Data & Lookups

* **`INITIAL_TASKS`** (`src/assets/tasks.ts`): Read-only static array of production tasks.
* **Module-level constants** (`src/app/page.tsx`):
  * `INITIAL_ORDER`: `number[]` derived from `INITIAL_TASKS.map((task) => task.id)`.
  * `TASK_MAP`: `Record<number, Task>` built via `toTaskMap(INITIAL_TASKS)` for $O(1)$ task lookups by ID.
  * `WORKSHOPS`: Unique workshop names extracted from `INITIAL_TASKS`.

### Component State (`src/app/page.tsx`)

* **`order: number[]`**: The single source of truth for the current schedule sequence, stored as an ordered array of task IDs (initialized to `INITIAL_ORDER`).
* **`history: number[][]`**: A stack of previous `order` snapshots used by **Undo** and cleared on **Reset**.
* **`filters: Filters`**: Active `{ workshop, status }` filter values (defaulting to `"all"`).
* **`view: TaskViewMode`**: Active view mode (`"table"` or `"timeline"`).
* **`selectedTaskId: number | null`**: Currently inspected task ID for the `TaskDetails` side panel.
* **`isDetailsOpen: boolean`**: Controls visibility of the `TaskDetails` panel.

### Derived State

Computed on render from `order`, `TASK_MAP`, and `filters`:

* `isFiltered` via `hasActiveFilters(filters)`
* `visibleTasks` via `filterTasks(order, TASK_MAP, filters)`
* `timeline` via `calculateTimeline(order, TASK_MAP)`
* `timelineById` (`Map<number, TimelineEntry>`)

State is held in memory only; there is no backend or `localStorage` persistence.

---

## 2. Drag & Drop Logic & Dependency Validation

### Pointer-Based Drag & Drop (`src/hooks/usePointerReorder.ts`)

Reordering is implemented with a custom hook using native Pointer Events (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) and non-passive `touchmove` listeners, shared by both `Table.tsx` (desktop rows and mobile cards) and `TaskTimeline.tsx`.

* **Activation:**
  * **Grip handle (`fromHandle = true`)**: Activates immediately (`holdDelay = 0`).
  * **Mouse on a row**: Activates after moving at least `4px` (`MOUSE_DRAG_THRESHOLD_PX`).
  * **Touch/pen on a row**: Activates after a `160ms` hold (`GRIP_HOLD_DELAY_MS`) within an `8px` movement tolerance (`HOLD_MOVE_TOLERANCE_PX`), triggering `navigator.vibrate(15)` when available.
* **Tracking & Dropping:**
  * While dragging, `findTargetIndex` compares `clientY` against the bounding rectangles of elements matching `data-table-row-index`, `data-mobile-row-index`, or `data-timeline-row-index`.
  * Auto-scrolls the window when the pointer enters a `56px` edge zone (`EDGE_SCROLL_ZONE_PX`) in `10px` increments.
  * Suppresses the trailing click event (`suppressNextClickRef`) so releasing a drag does not trigger an unintended click.
  * On `pointerup`, if `finalTarget !== index`, `moveItem` calls `onMove(rows[fromIndex], rows[toIndex])`.
* **Alternative Controls:** Both views also provide up/down step buttons (`ReorderControls.tsx` and `TaskTimeline.tsx`), and `TaskTimeline.tsx` additionally handles `Alt + ArrowUp` / `Alt + ArrowDown` on focused rows.

### Dependency Validation Before Committing (`src/utils/schedule.ts`)

Every move goes through `handleMove` in `src/app/page.tsx`, which calls `reorderTask(order, source.id, target.id, TASK_MAP)`:

1. **Candidate Order:** `reorderTask` clones `order`, removes `srcTaskId` from `srcIndex`, and inserts it at `tgtIndex` (`updatedOrder`).
2. **Validation (`findViolation`):** Iterates through `updatedOrder` while tracking completed task IDs in a `visited` `Set<number>`. For each task, it checks every `dependencyId` in `task.dependencyIds`. If any prerequisite has not appeared earlier in `updatedOrder` (`!visited.has(dependencyId)`), `findViolation` immediately returns a `DependencyViolation` with a descriptive conflict message.
3. **Commit or Reject:**
   * **Invalid:** `reorderTask` returns `{ ok: false, reason, violation }`. Neither `order` nor `history` is mutated, and `usePointerReorder` displays the error via `toast.error(...)`.
   * **Valid:** `page.tsx` pushes the previous `order` onto `history`, sets `order` to `result.order`, and shows a `toast.success(...)` confirmation.

---

## 3. Filtering & Why Drag & Drop Is Disabled When Active

### How Filters Are Applied

* `TopBar.tsx` updates `filters.workshop` and `filters.status` (each defaulting to `"all"`).
* `hasActiveFilters(filters)` returns `true` whenever either filter is not `"all"`.
* `filterOrder(order, TASK_MAP, filters)` filters the `order` array while preserving the current sequence, keeping only tasks that match both criteria. `filterTasks` maps those IDs to `Task` objects.
* **Table view (`TaskTable.tsx`):** Renders only `visibleTasks`.
* **Timeline view (`TaskTimeline.tsx`):** Continues rendering the full `scheduleOrder` so the sequential timeline remains intact, while dimming non-matching rows (`time-row-dimmed`) using `visibleSet`.

### Why Drag & Drop Is Disabled While Filters Are Active

When `isFiltered` is `true`:

* `page.tsx` passes `onRowMove={undefined}` to `TaskTable` (and `TaskTimeline` also checks `canReorder = onRowMove !== undefined && !filtersActive`).
* `handleMove` includes a guard returning `{ ok: false, reason: "Reordering disabled while filters are active..." }`.
* An amber status banner is displayed explaining the reason: hidden tasks make the exact drop position in the underlying full `order` ambiguous, so filters must be cleared before reordering.

---

## 4. Estimated Start & End Time Calculation

Estimated task windows are calculated in `calculateTimeline(order, tasks)` (`src/utils/schedule.ts`):

* Starts with `currHour = 0`.
* Iterates sequentially through `order`:
  * `startHour = currHour`
  * `endHour = currHour + (tasks[taskId]?.durationHours || 0)`
  * Advances `currHour += durationHours`
* Returns a `TimelineEntry[]` (`{ taskId, startHour, endHour }`).

This assumes strictly sequential execution from hour `0` with no parallel overlap. `TaskTable.tsx`, `TimelineBar.tsx`, and `TaskTimeline.tsx` use these values together with `scheduleTotalHours` (the final entry's `endHour`) to compute each bar's start offset and width percentages.

---

## 5. Third-Party Libraries & Rationale

### Runtime Dependencies (`task-scheduler/package.json`)

* **`next` (`16.5.2`)**: App Router structure (`layout.tsx`, `page.tsx`), Google Font optimization (`Inter`), and Turbopack bundling.
* **`react` (`19.3.1`) & `react-dom` (`19.3.1`)**: Component rendering and local state management (`useState`, `useRef`, `useEffect`).
* **`react-hot-toast` (`^2.6.1`)**: Lightweight notification primitives wrapped in `src/components/common/Toaster.tsx` for custom-styled, expandable error and success toasts.

### Development Dependencies

* **`tailwindcss` (`4.3.3`) & `@tailwindcss/turbopack` (`4.3.3`)**: Utility-first styling and custom theme tokens (`src/app/globals.css`).
* **`typescript` (`^5`)**: Strict static typing across task models, table columns, and scheduling utilities.
* **`eslint` (`^10`) & `eslint-config-next` (`16.5.2`)**: Code quality and Next.js/TypeScript linting.

### Intentionally Avoided Libraries

* **No external Drag & Drop library:** Handled directly via `usePointerReorder.ts` for full control over touch hold delays, edge scrolling, and validation feedback.
* **No external state library:** React `useState` in `page.tsx` is sufficient for the current scope.
* **No icon library:** Local SVG assets in `public/icons/` are rendered via CSS masking in `MaskIcon.tsx`.

---

## 6. Assumptions, Limitations & Out-of-Scope Features

### Assumptions

* **Sequential execution:** Only one task executes at a time, starting at hour `0`, with no parallel lanes, shifts, or calendar dates.
* **Valid initial dataset:** `INITIAL_TASKS` is assumed to start in a dependency-valid order with unique numeric IDs.

### Limitations & Intentionally Unimplemented Features

* **No backend or persistence:** Data is static (`src/assets/tasks.ts`) and changes are lost on page reload.
* **No task CRUD:** Creating, editing, or deleting tasks (or modifying dependencies, durations, and statuses) is outside the current scope.
* **Undo only (no Redo):** `history` supports stepping backward and resetting, but does not maintain a redo stack.
* **Partial keyboard reordering:** `TaskTimeline.tsx` supports `Alt + ArrowUp` / `Alt + ArrowDown`, while `Table.tsx` currently supports `Enter`/`Space` for selection and step buttons for reordering. Full, consistent keyboard reordering across both views was deferred.
* **No automated test suite:** `package.json` includes `dev`, `build`, `start`, and `lint`, with no unit or E2E test runner configured.
* **Unthrottled error toasts:** `Toaster.tsx` intentionally does not deduplicate or cap error toasts so repeated invalid moves always produce visible feedback.
* **Task-scoped components:** Components are built for this scheduler's specific requirements rather than prematurely generalized.