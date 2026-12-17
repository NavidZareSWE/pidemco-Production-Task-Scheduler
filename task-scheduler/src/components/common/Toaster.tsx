"use client";

import toast, {
  Toaster as HotToaster,
  resolveValue,
  type Toast,
} from "react-hot-toast";
import MaskIcon from "@/components/common/MaskIcon";

const DEFAULT_DURATION_MS = 4000;
const ERROR_DURATION_MS = 6000;

type ToastVariant = {
  card: string;
  iconWrap: string;
  dismiss: string;
  track: string;
  bar: string;
};

const VARIANT_STYLES: Record<"success" | "error" | "default", ToastVariant> = {
  success: {
    card: "border-emerald-600/35 bg-gradient-to-b from-white to-emerald-50/90 text-emerald-950 shadow-emerald-950/10",
    iconWrap: "bg-emerald-600 text-emerald-50",
    dismiss:
      "text-emerald-700/70 hover:bg-emerald-100/80 hover:text-emerald-950 focus-visible:ring-emerald-600/30",
    track: "bg-emerald-200/70",
    bar: "bg-emerald-600",
  },
  error: {
    card: "border-rose-600/40 bg-gradient-to-b from-white to-rose-50/90 text-rose-950 shadow-rose-950/10",
    iconWrap: "bg-rose-600 text-rose-50",
    dismiss:
      "text-rose-700/70 hover:bg-rose-100/80 hover:text-rose-950 focus-visible:ring-rose-600/30",
    track: "bg-rose-200/70",
    bar: "bg-rose-600",
  },
  default: {
    card: "border-brand-500/35 bg-gradient-to-b from-white to-brand-50/90 text-brand-700 shadow-brand-700/10",
    iconWrap: "bg-brand-600 text-brand-50",
    dismiss:
      "text-brand-700/70 hover:bg-brand-100/80 hover:text-brand-700 focus-visible:ring-brand-500/30",
    track: "bg-brand-100",
    bar: "bg-brand-500",
  },
};

function renderToastIcon(t: Toast) {
  if (t.type === "success") {
    return <MaskIcon src="/icons/check.svg" className="h-3.5 w-3.5" />;
  }

  if (t.type === "error") {
    return <MaskIcon src="/icons/alert.svg" className="h-3.5 w-3.5" />;
  }

  if (t.type === "loading") {
    return (
      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
    );
  }

  return <MaskIcon src="/icons/info.svg" className="h-3.5 w-3.5" />;
}

function ToastCard({ t }: { t: Toast }) {
  if (t.type === "custom") {
    return <>{resolveValue(t.message, t)}</>;
  }

  const variantKey =
    t.type === "success" || t.type === "error" ? t.type : "default";
  const variant = VARIANT_STYLES[variantKey];

  const duration =
    t.duration ??
    (t.type === "error" ? ERROR_DURATION_MS : DEFAULT_DURATION_MS);
  const showProgress =
    t.type !== "loading" && Number.isFinite(duration) && duration > 0;

  const iconStyle = t.iconTheme
    ? {
        backgroundColor: t.iconTheme.primary,
        color: t.iconTheme.secondary,
      }
    : undefined;

  return (
    <div
      {...t.ariaProps}
      style={t.style}
      className={`pointer-events-auto flex w-full min-w-[290px] max-w-[420px] flex-col overflow-hidden rounded-[7px] border shadow-lg transition-all duration-200 ${variant.card} ${
        t.visible
          ? "translate-y-0 scale-100 opacity-100"
          : "translate-y-2 scale-95 opacity-0"
      } ${t.className ?? ""}`}
    >
      <div className="flex items-start gap-3 px-4 py-3.5">
        <span
          aria-hidden="true"
          style={iconStyle}
          className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${variant.iconWrap}`}
        >
          {renderToastIcon(t)}
        </span>

        <div className="min-w-0 flex-1 whitespace-pre-line break-words text-[13.5px] font-medium leading-relaxed">
          {resolveValue(t.message, t)}
        </div>

        <button
          type="button"
          onClick={() => toast.dismiss(t.id)}
          aria-label="Dismiss notification"
          title="Dismiss"
          className={`-mt-0.5 -mr-1 inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[5px] transition-colors focus-visible:outline-none focus-visible:ring-2 ${variant.dismiss}`}
        >
          <MaskIcon src="/icons/clear.svg" className="h-3.5 w-3.5" />
        </button>
      </div>

      {showProgress && (
        <div aria-hidden="true" className={`h-1 w-full ${variant.track}`}>
          <div
            className={`toast-progress-bar h-full w-full origin-left group-hover/toaster:[animation-play-state:paused] ${variant.bar}`}
            style={{
              animationDuration: `${duration}ms`,
              animationPlayState: t.visible ? undefined : "paused",
            }}
          />
        </div>
      )}
    </div>
  );
}

export default function Toaster() {
  return (
    <HotToaster
      position="bottom-right"
      containerClassName="group/toaster"
      toastOptions={{
        duration: DEFAULT_DURATION_MS,
        success: {
          duration: DEFAULT_DURATION_MS,
        },
        error: {
          duration: ERROR_DURATION_MS,
        },
      }}
    >
      {(t) => <ToastCard t={t} />}
    </HotToaster>
  );
}
