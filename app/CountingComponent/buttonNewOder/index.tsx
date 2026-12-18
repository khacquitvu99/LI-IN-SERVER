"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";

interface OrderHeaderProps {
  showNewOrder?: boolean;
}

export default function OrderHeader({ showNewOrder = true }: OrderHeaderProps) {
  const pathname = usePathname();

  // Kiểm tra: Chỉ hiển thị khi showNewOrder = true VÀ đang ở đúng trang /counting
  const shouldRenderButton = showNewOrder && pathname === "/counting";

  if (!shouldRenderButton) {
    return null;
  }

  return (
    <Link
      href="/order"
      className="group relative inline-flex shrink-0 items-center gap-2 overflow-hidden whitespace-nowrap rounded-2xl border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 py-1.5 pl-1.5 pr-3 text-xs font-bold text-white backdrop-blur-md backdrop-saturate-150 select-none
                 shadow-[0_6px_20px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(180,83,9,0.25)]
                 transition-all duration-300 ease-out
                 hover:-translate-y-0.5 hover:from-amber-300 hover:to-amber-500 hover:shadow-[0_10px_28px_rgba(245,158,11,0.55),inset_0_1px_0_rgba(255,255,255,0.85),inset_0_-1px_0_rgba(180,83,9,0.25)]
                 active:translate-y-0 active:scale-[0.97]
                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80 focus-visible:ring-offset-2
                 sm:py-1.5 sm:pl-2 sm:pr-4 sm:text-sm"
    >
      {/* Vệt phản chiếu (specular) trên mặt kính */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/50 to-transparent"
      />

      {/* Ánh sáng quét ngang khi hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/60 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100"
      />

      {/* Icon trong viên kính nhỏ đồng bộ Sidebar */}
      <span className="relative grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-white/50 bg-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] transition-all duration-300 group-hover:scale-105 group-hover:bg-white/30 sm:h-7 sm:w-7 sm:rounded-xl">
        <Plus
          className="h-3.5 w-3.5 text-white transition-transform duration-300 group-hover:rotate-90 sm:h-4 sm:w-4"
          strokeWidth={2.5}
        />
      </span>

      <span className="relative tracking-wide">New Order</span>
    </Link>
  );
}
