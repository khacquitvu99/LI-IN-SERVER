"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { DropdownOption } from "@/components/attribute";

interface GlassSelectProps {
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  /** Nhãn đọc cho trình đọc màn hình (select không có <label> đi kèm) */
  ariaLabel?: string;
  /** Class cho khung ngoài, ví dụ "flex-1 min-w-0" */
  className?: string;
}

// Ô nhập kính: cùng ngôn ngữ với ô Customer Code trong Fillter
const FIELD =
  "w-full rounded-2xl border border-white/70 bg-white/55 text-gray-800 font-medium " +
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.3),0_2px_8px_rgba(120,80,0,0.06)] " +
  "transition-all duration-300 " +
  "hover:bg-white/70 hover:border-amber-200 " +
  "focus:outline-none focus:bg-white/85 focus:border-amber-300 focus:ring-4 focus:ring-amber-300/30 " +
  "disabled:cursor-not-allowed disabled:bg-gray-100/60 disabled:text-gray-400 disabled:border-gray-200/60 disabled:shadow-none";

/**
 * Dropdown tự dựng thay cho <select> gốc (danh sách của <select> do trình duyệt
 * vẽ nên không thể làm kính được). Có bàn phím: ↑ ↓ Home End Enter Space Esc.
 */
export default function GlassSelect({
  options,
  value,
  onChange,
  disabled = false,
  ariaLabel,
  className = "",
}: GlassSelectProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  const selectedIdx = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const selectedLabel =
    options.find((o) => o.value === value)?.label ?? value;

  const openList = () => {
    if (disabled || options.length === 0) return;
    setActiveIdx(selectedIdx);
    setOpen(true);
  };

  const choose = (next: string) => {
    setOpen(false);
    if (next !== value) onChange(next);
  };

  // Đóng khi click ra ngoài
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Giữ mục đang chọn bằng phím luôn nằm trong vùng nhìn thấy
  useEffect(() => {
    if (open) itemRefs.current[activeIdx]?.scrollIntoView({ block: "nearest" });
  }, [open, activeIdx]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) openList();
        else setActiveIdx((i) => Math.min(i + 1, options.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!open) openList();
        else setActiveIdx((i) => Math.max(i - 1, 0));
        break;
      case "Home":
        if (open) {
          e.preventDefault();
          setActiveIdx(0);
        }
        break;
      case "End":
        if (open) {
          e.preventDefault();
          setActiveIdx(options.length - 1);
        }
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (open) {
          const target = options[activeIdx];
          if (target) choose(target.value);
        } else {
          openList();
        }
        break;
      case "Escape":
      case "Tab":
        setOpen(false);
        break;
    }
  };

  return (
    <div className={`relative ${className}`} ref={rootRef}>
      <button
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={handleKeyDown}
        className={`${FIELD} flex cursor-pointer items-center justify-between gap-3 py-1.5 pl-3 pr-2.5 text-left text-xs sm:py-2 sm:pl-4 sm:text-sm ${
          open ? "border-amber-300 bg-white/85 ring-4 ring-amber-300/30" : ""
        }`}
      >
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-amber-600 transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Danh sách: tấm kính nổi, cùng ngôn ngữ với menu hồ sơ ở thanh nav */}
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className="animate-fade-up absolute left-0 top-full z-50 mt-2 max-h-64 w-max min-w-full max-w-[calc(100vw-2rem)] origin-top overflow-y-auto rounded-2xl border border-white/70 bg-white/90 p-1.5 backdrop-blur-2xl backdrop-saturate-150
                     shadow-[0_16px_48px_rgba(120,80,0,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]"
        >
          {options.map((opt, i) => {
            const isSelected = opt.value === value;
            const isActive = i === activeIdx;
            return (
              <li
                key={opt.id}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIdx(i)}
                onClick={() => choose(opt.value)}
                className={`flex cursor-pointer select-none items-center justify-between gap-4 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-150 sm:text-sm ${
                  isSelected
                    ? "border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 text-white shadow-[0_4px_12px_rgba(245,158,11,0.35),inset_0_1px_0_rgba(255,255,255,0.7)]"
                    : isActive
                      ? "border border-transparent bg-amber-100/80 text-amber-800"
                      : "border border-transparent text-gray-700"
                }`}
              >
                <span className="whitespace-nowrap">{opt.label}</span>
                {isSelected && <Check className="h-4 w-4 shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
