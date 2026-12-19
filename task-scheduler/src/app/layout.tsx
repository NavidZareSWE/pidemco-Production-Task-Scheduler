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
  applicationName: "ProductionFlow",
  title: {
    default: "Production Task Scheduler | ProductionFlow",
    template: "%s | ProductionFlow",
  },
  description:
    "Manage factory production tasks, reorder schedules with real-time dependency validation, inspect task dependency graphs, filter by workshop and status, and visualize sequential production timelines.",
  keywords: [
    "production task scheduler",
    "ProductionFlow",
    "factory schedule management",
    "manufacturing workflow",
    "task dependency validation",
    "dependency graph",
    "production timeline",
    "workshop scheduling",
    "drag and drop scheduler",
    "Next.js task scheduler",
  ],
  authors: [{ name: "NavidZareSWE", url: "https://github.com/NavidZareSWE" }],
  creator: "NavidZareSWE",
  category: "productivity",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "ProductionFlow",
    title: "Production Task Scheduler | ProductionFlow",
    description:
      "Organize factory production schedules with dependency-checked drag-and-drop reordering, workshop and status filtering, and sequential timeline visualization.",
  },
  twitter: {
    card: "summary",
    title: "Production Task Scheduler | ProductionFlow",
    description:
      "Organize factory production schedules with dependency-checked drag-and-drop reordering, workshop and status filtering, and sequential timeline visualization.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/favicon.png",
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
