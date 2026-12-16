
import { useState } from "react";

type DropdownProps = {
  options: readonly string[];
  title?: string;
  onSelect?: (option: string) => void;
};

export default function Dropdown({
  options,
  title,
  onSelect,
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState("");

  const handleSelect = (option: string) => {
    setSelected(option);
    setIsOpen(false);
    onSelect?.(option);
  };

  return (
    <div className="relative w-44 text-sm">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-left text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
          className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {options.map((option) => (
            <li key={option}>
              <button
                type="button"
                role="option"
                aria-selected={selected === option}
                onClick={() => handleSelect(option)}
                className={`w-full px-4 py-2.5 text-left transition-colors hover:bg-indigo-50 hover:text-indigo-700 ${
                  selected === option
                    ? "bg-indigo-50 font-medium text-indigo-700"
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
