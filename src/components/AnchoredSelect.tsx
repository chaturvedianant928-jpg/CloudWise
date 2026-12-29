"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface AnchoredSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Custom anchored dropdown that always opens right under the clicked trigger
 * and closes immediately on select, outside click, or Escape with a snappy
 * blended foreground/background gradient dissolve.
 */
export default function AnchoredSelect({
  value,
  onChange,
  options,
  placeholder = "Select option",
  ariaLabel,
  className = "",
}: AnchoredSelectProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const selected = options.find((o) => o.value === value) ?? null;

  function openMenu() {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setMounted(true);
    requestAnimationFrame(() => setOpen(true));
  }

  function closeMenu() {
    setOpen(false);
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setMounted(false);
      closeTimerRef.current = null;
    }, 135);
  }

  function toggleMenu() {
    if (open) closeMenu();
    else openMenu();
  }

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        if (open) closeMenu();
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape" && open) closeMenu();
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={toggleMenu}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-[#0b101b] px-3 py-2 text-left text-sm text-slate-100 whitespace-nowrap hover:border-slate-500/80 focus:border-[#6382ff] focus:outline-none transition-colors cursor-pointer"
      >
        <span className="truncate">
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
            open ? "rotate-180 text-slate-200" : ""
          }`}
        />
      </button>

      {mounted && (
        <div
          role="listbox"
          data-state={open ? "open" : "closed"}
          className="cw-popover absolute left-0 top-full z-50 mt-1.5 w-full min-w-[210px] max-h-64 overflow-y-auto rounded-lg p-1"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  closeMenu();
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left text-sm whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#6382ff]/15 text-white"
                    : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="truncate font-medium">{opt.label}</span>
                  {opt.hint && (
                    <span className="shrink-0 font-mono text-[11px] text-slate-500">
                      {opt.hint}
                    </span>
                  )}
                </span>
                {isSelected && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#8ea4ff]" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
