import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Production Task Scheduler | ProductionFlow",
  description:
    "Manage factory production tasks, organize schedules, validate task dependencies, filter by workshop and status, and visualize estimated production timelines.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={` h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
