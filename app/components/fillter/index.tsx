"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  LoaderPinwheel,
  MousePointerClick,
  Search,
  ArrowRight,
  ChevronDown,
  Check,
  X,
} from "lucide-react";
import { CUSTOMER_CODE } from "@/components/attribute";

interface FillterProps {
  disabled?: boolean;
}

// Ô nhập kính: nền trong, viền sáng, khi focus có vòng hổ phách và nền đặc hơn
const FIELD =
  "w-full rounded-2xl border border-white/70 bg-white/55 text-gray-800 font-medium " +
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.3),0_2px_8px_rgba(120,80,0,0.06)] " +
  "transition-all duration-300 " +
  "hover:bg-white/70 hover:border-amber-200 " +
  "focus:outline-none focus:bg-white/85 focus:border-amber-300 focus:ring-4 focus:ring-amber-300/30 " +
  "disabled:cursor-not-allowed disabled:bg-gray-100/60 disabled:text-gray-400 disabled:border-gray-200/60 disabled:shadow-none";

export default function Fillter({ disabled = false }: FillterProps) {
  const [selectedCustomer, setSelectedCustomer] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  // ----- Dropdown Customer Code tự dựng (thay cho <select> gốc) -----
  const options = CUSTOMER_CODE.filter((item) => item.isActive);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  const selectedIdx = Math.max(
    0,
    options.findIndex((o) => o.value === selectedCustomer),
  );
  const selectedLabel =
    options.find((o) => o.value === selectedCustomer)?.label ??
    selectedCustomer;

  // DIV1: Xử lý thay đổi Customer Code
  const selectCustomer = (value: string) => {
    setSelectedCustomer(value);
    setOpen(false);

    // Phát sự kiện cho DIV1
    const event = new CustomEvent("customerChanged", { detail: value });
    window.dispatchEvent(event);
  };

  const openList = () => {
    if (disabled) return;
    setActiveIdx(selectedIdx);
    setOpen(true);
  };

  // Đóng khi click ra ngoài
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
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
        if (open) selectCustomer(options[activeIdx].value);
        else openList();
        break;
      case "Escape":
      case "Tab":
        setOpen(false);
        break;
    }
  };

  // DIV2: Xử lý tìm kiếm độc lập theo Product Code hoặc Product Name
  const updateSearch = (value: string) => {
    setSearchTerm(value);

    // Phát sự kiện cho DIV2
    const event = new CustomEvent("productSearchChanged", { detail: value });
    window.dispatchEvent(event);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    updateSearch(e.target.value);

  const processingLink = (size: "sm" | "md") => (
    <Link
      href="/product-progress"
      className={`group relative inline-flex items-center gap-2 overflow-hidden whitespace-nowrap rounded-2xl border border-white/70 bg-white/55 font-bold text-gray-700
        shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(120,80,0,0.06)]
        transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-300 hover:bg-amber-100/70 hover:text-amber-700 hover:shadow-[0_6px_18px_rgba(245,158,11,0.22),inset_0_1px_0_rgba(255,255,255,0.9)]
        active:translate-y-0 active:scale-95
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80
        ${size === "sm" ? "px-3 py-1.5 text-sm" : "px-4 py-2 text-base"}`}
    >
      {/* Ánh sáng quét ngang khi hover */}
      <span className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/80 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100" />

      <span
        className={`relative grid shrink-0 place-items-center rounded-xl border border-white/60 bg-amber-100/70 text-amber-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] ${
          size === "sm" ? "h-6 w-6" : "h-7 w-7"
        }`}
      >
        <LoaderPinwheel
          className={`animate-spin ${size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"}`}
        />
      </span>
      <span className="relative">Processing</span>
      <ArrowRight
        className={`relative shrink-0 text-amber-600 transition-transform duration-300 group-hover:translate-x-1 ${
          size === "sm" ? "h-4 w-4" : "h-5 w-5"
        }`}
      />
    </Link>
  );

  return (
    <section
      className="relative z-30 flex flex-col justify-between gap-3 rounded-3xl border border-white/60 bg-white/40 p-3 backdrop-blur-2xl backdrop-saturate-150
                 shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]
                 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 sm:p-4"
    >
      {/* Lớp ánh sáng khuếch tán phủ lên mặt kính */}
      <span className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/60 via-white/5 to-amber-200/20" />

      {/* DIV1: Customer Code Filter */}
      <div className="relative flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start sm:gap-3">
        <div className="hidden items-center gap-3 sm:flex">
          <span className="grid h-10 w-10 place-items-center rounded-2xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.4),inset_0_1px_0_rgba(255,255,255,0.7)]">
            <MousePointerClick className="h-5 w-5" />
          </span>
          <label
            htmlFor="customer-code"
            className="text-lg font-bold text-amber-700"
          >
            Customer Code:
          </label>
        </div>

        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
          <div className="relative shrink-0" ref={dropdownRef}>
            <button
              type="button"
              id="customer-code"
              role="combobox"
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls="customer-code-list"
              disabled={disabled}
              onClick={() => (open ? setOpen(false) : openList())}
              onKeyDown={handleKeyDown}
              className={`${FIELD} flex min-w-28 cursor-pointer items-center justify-between gap-3 py-1.5 pl-3 pr-2.5 text-left text-xs sm:min-w-32 sm:py-2 sm:pl-4 sm:text-sm ${
                open
                  ? "border-amber-300 bg-white/85 ring-4 ring-amber-300/30"
                  : ""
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
                id="customer-code-list"
                role="listbox"
                aria-labelledby="customer-code"
                className="animate-fade-up absolute left-0 top-full z-50 mt-2 max-h-64 min-w-full w-max origin-top overflow-y-auto rounded-2xl border border-white/70 bg-white/80 p-1.5 backdrop-blur-2xl backdrop-saturate-150
                           shadow-[0_16px_48px_rgba(120,80,0,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]"
              >
                {options.map((cust, i) => {
                  const isSelected = cust.value === selectedCustomer;
                  const isActive = i === activeIdx;
                  return (
                    <li
                      key={cust.id}
                      ref={(el) => {
                        itemRefs.current[i] = el;
                      }}
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIdx(i)}
                      onClick={() => selectCustomer(cust.value)}
                      className={`flex cursor-pointer select-none items-center justify-between gap-4 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-150 sm:text-sm ${
                        isSelected
                          ? "border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 text-white shadow-[0_4px_12px_rgba(245,158,11,0.35),inset_0_1px_0_rgba(255,255,255,0.7)]"
                          : isActive
                            ? "border border-transparent bg-amber-100/80 text-amber-800"
                            : "border border-transparent text-gray-700"
                      }`}
                    >
                      <span>{cust.label}</span>
                      {isSelected && <Check className="h-4 w-4 shrink-0" />}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* DIV3 trên mobile nằm cùng 1 hàng với select */}
          <div className="shrink-0 sm:hidden">{processingLink("sm")}</div>
        </div>
      </div>

      {/* DIV2: Search by Product Code and Product Name */}
      <div className="group relative flex w-full items-center sm:max-w-md sm:flex-1">
        <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-amber-500 transition-all duration-300 group-focus-within:scale-110 group-focus-within:text-amber-600" />
        <input
          type="text"
          value={searchTerm}
          onChange={handleSearchChange}
          disabled={disabled}
          placeholder="Search by Product Name..."
          className={`${FIELD} py-2 pl-10 pr-9 text-xs placeholder:font-normal placeholder:text-gray-400 sm:text-sm`}
        />
        {searchTerm && !disabled && (
          <button
            type="button"
            onClick={() => updateSearch("")}
            aria-label="Xóa tìm kiếm"
            className="animate-fade-up absolute right-2.5 grid h-5 w-5 cursor-pointer place-items-center rounded-full bg-gray-200/70 text-gray-500 transition-all duration-200 hover:bg-amber-200 hover:text-amber-800 active:scale-90"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {/* DIV3 trên desktop (sm trở lên) */}
      <div className="relative hidden sm:block">{processingLink("md")}</div>
    </section>
  );
}
