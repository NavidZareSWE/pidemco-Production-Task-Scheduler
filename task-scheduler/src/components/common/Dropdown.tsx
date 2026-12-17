"use client";

import { useEffect, useRef, useState, type FocusEvent } from "react";
import MaskIcon from "@/components/common/MaskIcon";

type DropdownProps = {
  options: readonly string[];
  title?: string;
  onSelect?: (option: string) => void;
  className?: string;
};

export default function Dropdown({
  options,
  title,
  onSelect,
  className = "w-full sm:w-44",
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideEvent = (event: Event) => {
      const target = event.target as Node | null;
      if (
        containerRef.current &&
        target &&
        !containerRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handleOutsideEvent);
    document.addEventListener("focusin", handleOutsideEvent);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideEvent);
      document.removeEventListener("focusin", handleOutsideEvent);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsOpen(false);
    }
  };

  const handleSelect = (option: string) => {
    setSelected(option);
    setIsOpen(false);
    onSelect?.(option);
  };

  const activeValue = selected || title || "";

  return (
    <div
      ref={containerRef}
      onBlur={handleBlur}
      className={`relative text-sm ${className}`}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-slate-700 shadow-xs transition-colors hover:border-brand-500/40 hover:bg-surface-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/25 sm:min-h-10 sm:px-3.5"
      >
        <span className="min-w-0 truncate">{activeValue || "Select"}</span>

        <MaskIcon
          src="/icons/chevron-down.svg"
          className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-200 ${
            isOpen ? "rotate-180" : "rotate-0"
          }`}
        />
      </button>

      {isOpen && (
        <ul
          role="listbox"
          onMouseDown={(event) => event.preventDefault()}
          className="absolute left-0 z-50 mt-1.5 max-h-60 w-full min-w-[9.5rem] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {options.map((option) => {
            const isActive = activeValue === option;
            return (
              <li key={option}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onClick={() => handleSelect(option)}
                  className={`flex min-h-10 w-full cursor-pointer items-center px-3.5 py-2 text-left text-sm transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:bg-brand-50 focus-visible:text-brand-700 focus-visible:outline-none sm:min-h-9 ${
                    isActive
                      ? "bg-brand-50 font-medium text-brand-600"
                      : "text-slate-700"
                  }`}
                >
                  <span className="truncate">{option}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
