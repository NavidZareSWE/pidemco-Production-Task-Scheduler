const DEFAULT_WORKSHOP_COLOR = "#1668a3";

const WORKSHOP_COLORS: Record<string, string> = {
  Design: "#6366f1",
  Material: "#0891b2",
  Production: "#1668a3",
  Quality: "#10b981",
  Finishing: "#f59e0b",
  Packaging: "#ec4899",
  Maintenance: "#64748b",
};

export const getWorkshopColor = (workshop: string): string =>
  WORKSHOP_COLORS[workshop] ?? DEFAULT_WORKSHOP_COLOR;
