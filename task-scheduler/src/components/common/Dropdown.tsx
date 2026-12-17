"use client";

import { useEffect, useRef, useState, type FocusEvent } from "react";

type DropdownProps = {
  options: readonly string[];
  title?: string;
  onSelect?: (option: string) => void;
};

export default function Dropdown({ options, title, onSelect }: DropdownProps) {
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

    document.addEventListener("mousedown", handleOutsideEvent);
    document.addEventListener("focusin", handleOutsideEvent);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleOutsideEvent);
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

  return (
    <div
      ref={containerRef}
      onBlur={handleBlur}
      className="relative w-44 text-sm"
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-left text-slate-700 shadow-sm transition-colors hover:border-brand-500/40 hover:bg-surface-50 focus:outline-none focus:ring-2 focus:ring-brand-500/25"
      >
        <span>{selected || title || "Select"}</span>

        <span
          aria-hidden="true"
          className={`float-right inline-block text-lg leading-none text-slate-500 transition-transform duration-200 ${
            isOpen ? "-rotate-90" : "rotate-90"
          }`}
        >
          &gt;
        </span>
      </button>

      {isOpen && (
        <ul
          role="listbox"
          onMouseDown={(event) => event.preventDefault()}
          className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {options.map((option) => (
            <li key={option}>
              <button
                type="button"
                role="option"
                aria-selected={selected === option}
                onClick={() => handleSelect(option)}
                className={`w-full px-4 py-2.5 text-left transition-colors hover:bg-brand-50 hover:text-brand-700 ${
                  selected === option
                    ? "bg-brand-50 font-medium text-brand-600"
                    : "text-slate-700"
                }`}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
