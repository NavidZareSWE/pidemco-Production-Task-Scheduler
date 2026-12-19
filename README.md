# pidemco-Production-Task-Scheduler

A web application for managing factory production tasks, organizing execution order, validating task dependencies, filtering by workshop and status, and visualizing estimated sequential timelines.

## Table of Contents

* [Features](#features)
* [Tech Stack](#tech-stack)
* [Getting Started](#getting-started)
  * [Prerequisites](#prerequisites)
  * [Installation](#installation)
  * [Running the Project](#running-the-project)
  * [Available Scripts](#available-scripts)
* [Project Structure](#project-structure)
* [How I Use AI](#how-i-use-ai)
* [Design Decisions & Trade-offs](#design-decisions--trade-offs)
* [Future Improvements](#future-improvements)
* [License](#license)

## Features

* **Separate Table & Timeline Views:** Toggle between a structured table view (with responsive stacked cards on mobile) and a dedicated estimated production timeline view without crowding both onto the same screen.
* **Sequential Timeline Calculation:** Automatically computes start and end hours sequentially from hour `0` with no parallel overlap, displaying progress bars and color-coded status/independence indicators.
* **Dependency Validation & Conflict Protection:** Validates every reorder against prerequisite dependencies and blocks invalid moves before they break the schedule.
* **Drag-and-Drop & Step Reordering:** Reorder tasks via a custom pointer-based drag hook (`usePointerReorder`) or up/down step controls, complete with visual drop indicators and haptic feedback on touch devices.
* **Workshop & Status Filtering:** Filter tasks by workshop and status (`Completed`, `Ready`, `Waiting`) with a sticky glassmorphism top bar. Reordering is automatically disabled while filters are active to prevent ambiguous drop positions.
* **Task Details & Dependency Graph:** Select any task to open a side panel showing its metadata, estimated time window, position, and an interactive dependency graph linking to prerequisites and dependent tasks.
* **Undo & Reset History:** Maintains an in-memory history stack so you can undo reorder steps individually or reset the schedule and filters to their initial state.
* **Real-Time Toast Notifications:** Immediate bottom-right feedback via `react-hot-toast` with expandable error details and a progress bar.
* **Brand-Aligned, Icon-Driven UI:** Styled with colors sourced directly from [pidmco.ir](https://www.pidmco.ir/) and custom SVG mask icons for an intuitive, symbol-first interface.

## Tech Stack

* **Framework:** Next.js `16.5.2` (App Router, Turbopack)
* **Library:** React `19.3.1`
* **Language:** TypeScript `^5`
* **Styling:** Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`)
* **Notifications:** `react-hot-toast` `^2.6.1`
* **Linting:** ESLint `^10` with `eslint-config-next`

## Getting Started

### Prerequisites

* Node.js `>= 20` (as required by `@types/node: ^20` and Next.js 16)
* `npm`

### Installation

```bash
git clone https://github.com/NavidZareSWE/pidemco-Production-Task-Scheduler
cd task-scheduler
npm install
```

### Running the Project

```bash
npm run dev
```

Open <http://localhost:3000> in your browser to view the application.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Next.js development server. |
| `npm run build` | Builds the application for production. |
| `npm run start` | Runs the production server after building. |
| `npm run lint` | Runs ESLint across the project. |

## Project Structure

```text
.
├── LICENSE
├── .gitignore
└── task-scheduler/
    ├── public/
    │   └── icons/                # SVG icons rendered via MaskIcon
    ├── src/
    │   ├── app/
    │   │   ├── globals.css       # Tailwind theme tokens and timeline styles
    │   │   ├── layout.tsx        # Root layout, metadata, and Inter font setup
    │   │   └── page.tsx          # Main page state, filtering, history, and layout
    │   ├── assets/
    │   │   └── tasks.ts          # Initial static production task dataset
    │   ├── components/
    │   │   ├── common/           # Dropdown, MaskIcon, ReorderControls, Toaster
    │   │   ├── module/           # Table, TaskTable, TaskTimeline, TaskDetails, DependencyGraph, StatusBadge, TimelineBar
    │   │   └── templates/        # TopBar (filters, undo, reset)
    │   ├── constants/            # Icon paths, schedule defaults, toast durations
    │   ├── hooks/
    │   │   └── usePointerReorder.ts  # Pointer/touch drag-and-drop & step reordering logic
    │   ├── types/                # TypeScript definitions for tasks and table columns
    │   └── utils/                # Dependency validation, timeline calculation, workshop colors
    ├── eslint.config.mjs
    ├── next.config.ts
    ├── package.json
    └── tsconfig.json
```

## How I Use AI

I use AI as a development assistant to write code faster, refactor and name functions, classes, and files, and draft documentation. Because it tends to generate more code than needed, I always review its output to keep unnecessary code out and prevent technical debt down the road. While many developers are moving toward a fully agentic workflow, I'm not there yet—I prefer a hybrid approach focused on understanding the codebase myself rather than letting AI write and manage everything.

## Design Decisions & Trade-offs

* **No drag-from-anywhere on timeline bars:** On both desktop and mobile, combining hover tooltips with full-bar dragging creates a messy, frustrating UX. Restricting where dragging starts keeps interaction predictable and clean.
* **Separate Timeline and Table views:** Instead of showing both the timeline and table on the same page, each lives in its own dedicated view to reduce clutter and keep focus clear.
* **Unrestricted bottom-right error toasts:** Error and invalid-move toast notifications are shown in the bottom-right corner without deduplication or rate-limiting. While repeated invalid moves can stack and fill the screen, this was an intentional choice to guarantee constant, unmistakable feedback to the user.
* **Brand-aligned color palette:** The colors were taken directly from the [pidmco.ir](https://www.pidmco.ir/) website so the scheduler feels visually consistent with the organization.
* **Intuitive, symbol-first UI:** Most controls rely on recognizable icons and familiar conventions from other apps so the interface can be understood immediately without extra reading.

## Future Improvements

* **Keyboard accessibility for reordering tasks:** Adding smooth keyboard-based task reordering—held back for now while figuring out how to make the UX feel natural and intuitive.
* **Backend integration:** Connecting the scheduler to a real backend API instead of relying on static data (`src/assets/tasks.ts`).
* **Component generalization:** The current code is intentionally scoped to the task requirements. When real reuse scenarios emerge, the relevant components should be refactored into generic, reusable components to avoid repeated changes.

## License

This project is licensed under the MIT License — see the [LICENSE](./LICENSE) file for details.
