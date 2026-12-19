import { Inter } from "next/font/google";
import type { Metadata } from "next";
import "./globals.css";

const inter = Inter({
  fallback: ["system-ui", "arial"],
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Production Task Scheduler | ProductionFlow",
  description:
    "Manage factory production tasks, organize schedules, validate task dependencies, filter by workshop and status, and visualize estimated production timelines.",
    icons: {
    icon: "/favicon.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={` h-full antialiased ${inter.variable}`}>
      <body className="min-h-full flex flex-col bg-slate-100/70">
        {children}
      </body>
    </html>
  );
}
