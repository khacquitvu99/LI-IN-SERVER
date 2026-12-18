"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { useState } from "react";
import {
  LayoutDashboard,
  FlaskConical,
  Layers,
  Cpu,
  BrushCleaning,
  Sparkles,
  LogOut,
  PencilSparkles,
  GemIcon,
  Menu,
  Printer3d,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface NavItem {
  href: string;
  match: string; // tiền tố pathname để xác định đang active
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/counting", match: "/counting", label: "Counting", icon: Layers },
  {
    href: "/design3D",
    match: "/design3D",
    label: "Design",
    icon: PencilSparkles,
  },
  {
    href: "/printing",
    match: "/printing",
    label: "Printing 3D",
    icon: Printer3d,
  },
  { href: "/CNC", match: "/CNC", label: "CNC/R&D", icon: Printer3d },
  { href: "/casting", match: "/casting", label: "Casting", icon: Cpu },
  {
    href: "/sanding",
    match: "/sanding",
    label: "Sanding",
    icon: BrushCleaning,
  },
  { href: "/settinggem", match: "/setting", label: "Setting", icon: GemIcon },
  {
    href: "/polishing",
    match: "/polishing",
    label: "Polishing",
    icon: Sparkles,
  },
  { href: "/plating", match: "/plating", label: "Plating", icon: FlaskConical },
];

const ADMIN_ITEM: NavItem = {
  href: "/admin",
  match: "/admin",
  label: "Admin Dashboard",
  icon: LayoutDashboard,
};

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass ---- */

// Viền sáng phía trên + bóng mờ phía dưới, tạo cảm giác tấm kính dày
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`group relative flex items-center gap-3 overflow-hidden rounded-2xl border px-2.5 py-2 text-xs font-bold
        transition-all duration-300 ease-out select-none
        active:scale-[0.97]
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80
        ${
          active
            ? "border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 text-white backdrop-blur-md shadow-[0_6px_20px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(180,83,9,0.25)]"
            : "border-transparent text-gray-700 hover:border-white/60 hover:bg-white/45 hover:text-amber-700 hover:shadow-[0_4px_14px_rgba(120,80,0,0.08),inset_0_1px_0_rgba(255,255,255,0.8)]"
        }`}
    >
      {/* Vệt phản chiếu (specular) trên mặt kính của mục active */}
      {active && (
        <span className="pointer-events-none absolute inset-x-2 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/50 to-transparent" />
      )}

      {/* Ánh sáng quét ngang khi hover */}
      {!active && (
        <span className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/70 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100" />
      )}

      {/* Icon trong viên kính nhỏ */}
      <span
        className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-xl border transition-all duration-300 ${
          active
            ? "border-white/50 bg-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] scale-105"
            : "border-white/60 bg-white/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] group-hover:scale-110 group-hover:-rotate-6 group-hover:bg-amber-100/70"
        }`}
      >
        <Icon
          className={`h-4 w-4 transition-colors duration-300 ${
            active ? "text-white" : "text-gray-600 group-hover:text-amber-600"
          }`}
          strokeWidth={active ? 2.25 : 1.75}
        />
      </span>

      <span
        className={`relative truncate transition-transform duration-300 ${
          active ? "translate-x-0.5" : "group-hover:translate-x-1"
        }`}
      >
        {item.label}
      </span>

      {active && (
        <span className="relative ml-auto mr-1 flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
        </span>
      )}
    </Link>
  );
}

export default function Sidebar({
  defaultOpen = true,
}: {
  defaultOpen?: boolean;
}) {
  const pathname = usePathname();
  const { user } = useSelector((state: RootState) => state.auth);
  const userRole = user?.role;

  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <>
      {/* NÚT MỞ SIDEBAR */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed left-4 top-4 z-50 grid h-11 w-11 place-items-center rounded-2xl border border-white/60 bg-white/50 text-amber-700 backdrop-blur-xl backdrop-saturate-150
                     shadow-[0_8px_24px_rgba(120,80,0,0.18),inset_0_1px_0_rgba(255,255,255,0.9)]
                     transition-all duration-300 hover:scale-105 hover:bg-white/70 active:scale-95 cursor-pointer"
          title="Mở Menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      )}

      {/* SIDEBAR: tấm kính nổi (floating) */}
      <aside
        className={`fixed left-3 top-0 bottom-3 z-50 flex w-64 flex-col justify-between overflow-y-auto rounded-3xl border border-white/60 p-4 pt-5
          bg-white/90 supports-backdrop-filter:bg-white/40 backdrop-blur-2xl backdrop-saturate-150
          ${GLASS_EDGE}
          transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]
          ${isOpen ? "translate-x-0 opacity-100" : "translate-x-[-120%] opacity-0 pointer-events-none"}`}
      >
        {/* Lớp ánh sáng khuếch tán phủ lên toàn bộ tấm kính */}
        <span className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/60 via-white/5 to-amber-200/20" />

        <div className="relative space-y-6">
          {/* LOGO & NÚT ĐÓNG */}
          <div className="flex items-center justify-between rounded-2xl border border-white/60 bg-white/40 px-2.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7)]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-sm font-bold uppercase tracking-wider text-gray-900">
                  Li-In Jewelry
                </h1>
                <p className="text-[11px] font-semibold text-amber-700">
                  {userRole || "Guest"}
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="cursor-pointer rounded-xl p-1.5 text-gray-500 transition-all duration-200 hover:rotate-90 hover:bg-white/70 hover:text-gray-800 active:scale-90"
              title="Thu gọn Menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* DANH SÁCH MENU */}
          <nav className="space-y-1">
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-gray-500">
              Processing List
            </p>

            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={pathname.startsWith(item.match)}
              />
            ))}

            {userRole === "Admin" && (
              <>
                <div className="pt-2 pb-1">
                  <hr className="border-white/60" />
                </div>
                <NavLink
                  item={ADMIN_ITEM}
                  active={pathname.startsWith(ADMIN_ITEM.match)}
                />
              </>
            )}
          </nav>
        </div>

        {/* USER & ĐĂNG XUẤT */}
        <div className="relative mt-4 space-y-2 border-t border-white/60 pt-4">
          <div className="rounded-2xl border border-white/60 bg-white/40 px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
            <p className="truncate text-[11px] font-bold text-gray-800">
              {user?.name || "Tài khoản"}
            </p>
            <p className="truncate text-[10px] text-gray-600">
              {user?.email || "Chưa đăng nhập"}
            </p>
          </div>

          <button
            onClick={() => {
              localStorage.removeItem("acc_current_user");
              localStorage.removeItem("amber_current_user");
              window.location.href = "/login";
            }}
            className="group flex w-full cursor-pointer items-center gap-2 rounded-2xl border border-transparent px-3.5 py-2.5 text-xs font-bold text-red-600 transition-all duration-200 hover:border-red-200/60 hover:bg-red-500/10 active:scale-[0.97]"
          >
            <LogOut className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
